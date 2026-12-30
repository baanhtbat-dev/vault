/**
 * Vercel Serverless Function: GET /api/steam
 * Đồng bộ toàn bộ thư viện game Steam, số giờ chơi và ảnh bìa dọc.
 * Tùy chọn: ?achievements=1 để kiểm tra % thành tựu cho top 15 game chơi nhiều nhất
 * (giới hạn số lượng để tránh timeout của Vercel Hobby plan).
 *
 * Biến môi trường cần cấu hình trên Vercel:
 *   - STEAM_API_KEY : Lấy tại https://steamcommunity.com/dev/apikey
 *   - STEAM_ID      : SteamID64 (dãy 17 số) của bạn (Privacy -> Game details: Public)
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.STEAM_API_KEY;
  const steamId = process.env.STEAM_ID;

  if (!apiKey || !steamId) {
    return res.status(400).json({
      error: 'Thiếu biến môi trường STEAM_API_KEY hoặc STEAM_ID trên Vercel.',
      hint: 'Vào Vercel -> Project Settings -> Environment Variables để thêm 2 biến này rồi Redeploy.'
    });
  }

  try {
    const ownedUrl =
      `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/` +
      `?key=${encodeURIComponent(apiKey)}` +
      `&steamid=${encodeURIComponent(steamId)}` +
      `&include_appinfo=1` +
      `&include_played_free_games=1` +
      `&format=json`;

    const response = await fetch(ownedUrl);
    if (!response.ok) {
      throw new Error(`Steam API trả về HTTP ${response.status}`);
    }

    const data = await response.json();
    const rawGames = data?.response?.games || [];

    // Sắp xếp theo giờ chơi giảm dần
    rawGames.sort((a, b) => (b.playtime_forever || 0) - (a.playtime_forever || 0));

    const games = rawGames.map((g) => ({
      appid: g.appid,
      title: g.name,
      playtimeHours: Number(((g.playtime_forever || 0) / 60).toFixed(1)),
      playtimeRecentHours: Number(((g.playtime_2weeks || 0) / 60).toFixed(1)),
      lastPlayed: g.rtime_last_played || null,
      coverUrl: `https://cdn.cloudflare.steamstatic.com/steam/apps/${g.appid}/library_600x900.jpg`,
      coverFallback: `https://cdn.cloudflare.steamstatic.com/steam/apps/${g.appid}/header.jpg`,
      achievementPct: null,
      completed100: false
    }));

    // Tùy chọn kiểm tra % thành tựu cho top 15 game chơi nhiều nhất
    if (req.query.achievements === '1') {
      const top = games.filter((g) => g.playtimeHours > 0).slice(0, 15);
      await Promise.all(
        top.map(async (game) => {
          try {
            const achUrl =
              `https://api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v1/` +
              `?key=${encodeURIComponent(apiKey)}` +
              `&steamid=${encodeURIComponent(steamId)}` +
              `&appid=${game.appid}`;
            const achRes = await fetch(achUrl);
            if (!achRes.ok) return;
            const achData = await achRes.json();
            const list = achData?.playerstats?.achievements;
            if (Array.isArray(list) && list.length > 0) {
              const unlocked = list.filter((a) => a.achieved === 1).length;
              game.achievementPct = Math.round((unlocked / list.length) * 100);
              game.completed100 = unlocked === list.length;
            }
          } catch {
            // Bỏ qua game không có thành tựu hoặc lỗi riêng lẻ
          }
        })
      );
    }

    // Cache nhẹ 5 phút trên CDN Vercel để không spam Steam API
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      count: games.length,
      syncedAt: new Date().toISOString(),
      games
    });
  } catch (err) {
    return res.status(500).json({
      error: 'Không thể đồng bộ từ Steam.',
      details: err.message
    });
  }
}
