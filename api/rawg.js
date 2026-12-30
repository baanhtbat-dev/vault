/**
 * Vercel Serverless Function: GET /api/rawg?q=<tên_game>
 * Tìm ảnh bìa và thông tin cho game Nintendo Switch, Retro, PS, Xbox... qua RAWG API.
 *
 * Biến môi trường cần cấu hình trên Vercel:
 *   - RAWG_API_KEY : Lấy miễn phí tại https://rawg.io/apidocs
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.RAWG_API_KEY;
  const query = String(req.query.q || '').trim();

  if (!query) {
    return res.status(400).json({ error: 'Thiếu tham số tìm kiếm ?q=' });
  }
  if (!apiKey) {
    return res.status(400).json({
      error: 'Thiếu biến môi trường RAWG_API_KEY trên Vercel.',
      hint: 'Đăng ký key miễn phí tại https://rawg.io/apidocs rồi thêm RAWG_API_KEY vào Vercel Environment Variables.'
    });
  }

  try {
    const url =
      `https://api.rawg.io/api/games` +
      `?key=${encodeURIComponent(apiKey)}` +
      `&search=${encodeURIComponent(query)}` +
      `&page_size=6`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`RAWG API trả về HTTP ${response.status}`);
    }

    const data = await response.json();
    const results = (data?.results || []).map((g) => ({
      id: g.id,
      title: g.name,
      released: g.released || null,
      img: g.background_image || '',
      platforms: (g.platforms || []).map((p) => p.platform?.name).filter(Boolean).slice(0, 4),
      genres: (g.genres || []).map((x) => x.name).filter(Boolean).slice(0, 3)
    })).filter((g) => g.img);

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ results });
  } catch (err) {
    return res.status(500).json({
      error: 'Không tìm được ảnh từ RAWG API.',
      details: err.message
    });
  }
}
