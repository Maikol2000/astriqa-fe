# Astriqa FE

Frontend Astriqa được xây dựng bằng Next.js và xuất thành trang tĩnh để chạy trên Cloudflare Pages.

## Phát triển

Yêu cầu Node.js 20.19+ và npm.

```bash
npm install
npm run dev
```

Mở `http://localhost:3000` để xem giao diện. Tạo bản build tĩnh bằng:

```bash
npm run build
```

Next.js xuất website vào thư mục `out/`.

## Cloudflare Pages

Kết nối repository này với Cloudflare Pages và đặt:

- Build command: `npm run build`
- Build output directory: `out`
- Root directory: `/`

Không deploy website tĩnh bằng lệnh `wrangler deploy` dành cho Workers. Khi cần deploy thủ công, dùng `npx wrangler pages deploy out`.
