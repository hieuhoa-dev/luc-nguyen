# Lục Nguyên

![Màn hình chính: sáu hộ vệ hình học đứng sau Chấm, giọt mực nhỏ](docs/title.jpg)

Game hành động đấu boss 3D góc chéo, có cốt truyện, vẽ theo phong cách tranh khắc gỗ Đông Hồ. Bạn là **Chấm**, một giọt mực chưa có hình. Hạ mỗi hộ vệ, Chấm nhận nguyên tố và học luôn hình dạng của họ.

- 7 boss, mỗi boss có 2 giai đoạn
- 6 nguyên tố khắc nhau theo vòng, mỗi hệ có bộ chiêu riêng
- 2 độ khó và 2 kết truyện
- Chơi bằng bàn phím và chuột, hoặc cảm ứng trên điện thoại

## Sáu hộ vệ và Điểm Không

| Triều Mẫu: hình tròn, hệ Thủy | Lò Tổ: ngôi sao, hệ Hỏa |
|---|---|
| ![Trận đấu Triều Mẫu](docs/thuy.jpg) | ![Trận đấu Lò Tổ](docs/hoa.jpg) |
| **Rễ Già: lục giác, hệ Mộc** | **Trấn Sơn: hình vuông, hệ Thổ** |
| ![Trận đấu Rễ Già](docs/moc.jpg) | ![Trận đấu Trấn Sơn](docs/tho.jpg) |
| **Tam Lôi: tam giác, hệ Lôi** | **Vô Phong: trăng khuyết, hệ Phong** |
| ![Trận đấu Tam Lôi](docs/loi.jpg) | ![Trận đấu Vô Phong](docs/phong.jpg) |
| **Điểm Không: đổi cả sáu hình** | **Bản đồ sáu xứ** |
| ![Trận đấu Điểm Không](docs/diem-khong.jpg) | ![Bản đồ](docs/map.jpg) |

Vòng khắc hệ: Thủy > Hỏa > Mộc > Thổ > Lôi > Phong > Thủy. Đánh hệ bị khắc gây 1,5 lần sát thương, đánh ngược lại chỉ gây 0,75 lần.

## Ba chiêu

1. **Đánh thường:** chuỗi 3 nhát.
2. **Chiêu hồi:** dùng lại sau 5 đến 8 giây.
3. **Tuyệt kỹ:** cần đầy thanh nộ. Đánh trúng, né sát và trúng đòn đều tích nộ.

## Điều khiển

| | Máy tính | Điện thoại |
|---|---|---|
| Di chuyển | WASD hoặc phím mũi tên | Kéo nửa trái màn hình |
| Đánh thường | J hoặc chuột trái | Nút Đánh |
| Chiêu 2 | K hoặc chuột phải | Nút chiêu 2 |
| Chiêu 3 | L | Nút chiêu 3 |
| Lướt né | Space | Nút Lướt |
| Đổi hệ | Phím 1 đến 7 | Ô nguyên tố phía trên |
| Tạm dừng | Esc | Nút góc phải |

<img src="docs/mobile.jpg" alt="Giao diện trên điện thoại" width="300">

## Chạy trên máy

Game không cần bước build, chỉ cần một máy chủ web tĩnh và kết nối mạng để tải Three.js và phông chữ.

```bash
python3 -m http.server 8000
```

Sau đó mở `http://localhost:8000`.

Máu, sát thương và lời thoại nằm trong [`js/data.js`](js/data.js). Đòn đánh của boss nằm trong [`js/bosses.js`](js/bosses.js).
