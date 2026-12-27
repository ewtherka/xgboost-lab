# Đăng ký XGBoost Lab với Iframely

Mở [biểu mẫu của Iframely](https://iframely.com/qa/request), nhập tên và email nhận phản hồi, chọn **To add myself as a publisher** rồi bấm **Proceed to request**. Dùng nút sao chép ở góc từng khối bên dưới để điền vào ô cùng tên.

### App name

```text
XGBoost Lab
```

### Website

```text
https://ewtherka.github.io/xgboost-lab/
```

### About your app

```text
XGBoost Lab is a public, Vietnamese-language educational website. Students explore 11 interactive experiments using nine fictional room listings. They can select a room, rotate 3D plots and change classification thresholds.

Please review the URLs under https://ewtherka.github.io/xgboost-lab/ for interactive iframe support in Canva presentations. Each experiment and each standalone view has a static Iframely discovery link in the HTML head. The browser runs JavaScript for interaction. No account or additional installation is required.
```

Chọn **My app is live**. Tùy chọn đưa vào danh mục công khai của Iframely có thể để trống.

### Example URLs

```text
https://ewtherka.github.io/xgboost-lab/embed/phan-du.html
https://ewtherka.github.io/xgboost-lab/embed/phan-loai-3d.html
https://ewtherka.github.io/xgboost-lab/embed/cay-1.html
https://ewtherka.github.io/xgboost-lab/embed/cay-2.html
https://ewtherka.github.io/xgboost-lab/embed/phan-loai.html
https://ewtherka.github.io/xgboost-lab/4-7.html
https://ewtherka.github.io/xgboost-lab/embed/4-7.html
```

### Example embed code

```html
<iframe src="https://ewtherka.github.io/xgboost-lab/embed/phan-du.html" title="Phần dư · Hai điểm lá · XGBoost Lab" width="1280" height="720" style="display:block;width:100%;height:auto;aspect-ratio:16/9;border:0"></iframe>
```

### My rich media supports

Chọn **Iframely protocol discovery**. Các trang khai báo trực tiếp thẻ `<link rel="iframely">` trong HTML. Trình thu thập có thể tìm thấy thẻ này trước khi JavaScript chạy. Không cần chọn oEmbed, Twitter Cards hay các ô dành cho ứng dụng một trang.

### Your documentation

```text
https://ewtherka.github.io/xgboost-lab/embed/
```

Kiểm tra lại thông tin liên hệ và bấm **Submit**. Đây là hướng dẫn điền đơn. Quyết định hỗ trợ nguồn nhúng thuộc về Iframely và Canva.

## Kiểm tra sau khi được duyệt

1. Mở [danh sách demo](https://ewtherka.github.io/xgboost-lab/embed/), chọn một phần và bấm **Sao chép link**.
2. Trong Canva, mở **Ứng dụng → Nhúng (Embed)** rồi dán URL. Mã HTML dành cho các trang web cho phép iframe.
3. Thử kéo đồ thị trong chế độ trình chiếu. Nếu vẫn lỗi, kiểm tra URL với [Iframely Debugger](https://debug.iframely.com/) và gửi kết quả khi phản hồi lại Iframely.
