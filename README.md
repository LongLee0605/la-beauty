# Lá Beauty

Cửa hàng mỹ phẩm và trang quản trị đặt chung sau Nginx khi chạy bằng Docker. Cửa hàng nhận đơn thanh toán khi nhận hàng (COD). Nhân viên quản lý sản phẩm, tồn kho và trạng thái giao hàng trong trang quản trị.

[Chạy nhanh](#chạy-nhanh-bằng-docker) · [Thao tác](#thao-tác-trên-cửa-hàng-và-trang-quản-trị) · [Phát triển](#phát-triển-và-kiểm-thử-trên-windows) · [Sao lưu](#dữ-liệu-sao-lưu-và-khôi-phục) · [Triển khai HTTPS](#triển-khai-bằng-https)

## Chạy nhanh bằng Docker

Cần Node.js 24 trở lên và Docker có Compose. Trên Windows, dùng Docker Desktop với Linux containers. Mở PowerShell tại thư mục gốc chứa `compose.yaml` và chạy một lệnh.

```powershell
npm.cmd start
```

Lệnh tự tìm Docker CLI, kiểm tra cấu hình, build và khởi động frontend, backend cùng SQLite qua Compose. Khi Engine chưa phản hồi trên Windows hoặc macOS, CLI thử mở Docker Desktop rồi chờ Engine sẵn sàng. Terminal hiện địa chỉ truy cập sau khi kiểm tra thành công `/api/health`. Trên macOS hoặc Linux, dùng `npm start`. [Lệnh mở Docker Desktop](https://docs.docker.com/reference/cli/docker/desktop/start/)

| Lệnh tại thư mục gốc | Thao tác |
|---|---|
| `npm.cmd start` | Khởi động hoặc cập nhật container sau khi sửa source |
| `npm.cmd start -- --verbose` | Khởi động với log build chi tiết khi cần tìm lỗi |
| `npm.cmd run status` | Xem trạng thái dịch vụ và địa chỉ đang mở |
| `npm.cmd run logs` | Theo dõi log của frontend và backend |
| `npm.cmd run logs -- --once` | Xem log gần đây rồi trả terminal |
| `npm.cmd stop` | Dừng dịch vụ, giữ dữ liệu trong volume |

Có thể chạy trực tiếp bằng Docker Compose trên máy chỉ cài Docker. Khởi động Docker Engine trước khi dùng lệnh dưới đây.

```powershell
docker compose up --build -d --wait
```

| Địa chỉ mặc định | Mục đích |
|---|---|
| [http://localhost:3000/](http://localhost:3000/) | Cửa hàng |
| [http://localhost:3000/admin/](http://localhost:3000/admin/) | Trang quản trị. Mật khẩu demo là `labeauty-demo` nếu chưa cấu hình `ADMIN_PASSWORD` |
| [http://localhost:3000/api/health](http://localhost:3000/api/health) | Kiểm tra API truy cập được cơ sở dữ liệu. Kết quả mong đợi là `{"status":"ok"}` |

Cấu hình mặc định mở cổng 3000 trên máy hiện tại (`127.0.0.1`). Để đổi cổng, tạo `.env` ở gốc từ [mẫu cấu hình](.env.example) nếu cần, sửa `WEB_PORT` rồi chạy lại lệnh khởi động. Xem [Khắc phục sự cố](#khắc-phục-sự-cố) nếu PowerShell chưa nhận lệnh `docker`.

## Thao tác trên cửa hàng và trang quản trị

### Đăng bán sản phẩm

1. Đăng nhập `/admin/`. Trên màn hình nhỏ, mở **Menu quản trị** để chuyển trang.
2. Vào **Sản phẩm** → **Thêm sản phẩm**. Nhập tên, mã SKU duy nhất, thương hiệu, danh mục, giá bán và số lượng tồn. Giá gốc có thể để trống. Nếu nhập, giá gốc phải cao hơn giá bán.
3. Ảnh là tùy chọn. Có thể tải JPG, PNG hoặc WebP dung lượng tối đa 4 MB.
4. Chọn **Đang bán** để sản phẩm xuất hiện trên cửa hàng, hoặc **Bản nháp** để lưu và tiếp tục chỉnh sửa. Nhấn **Lưu sản phẩm**. Dùng **Sửa**, **Ẩn** hoặc **Đăng bán** ngay trên danh sách để cập nhật.
5. Tìm sản phẩm theo tên hoặc SKU trên cửa hàng. Bật **Hiển thị trong sản phẩm nổi bật** nếu muốn đưa sản phẩm lên phần nổi bật của trang chủ.

### Nhập xuất kho

Trong **Sản phẩm**, nhấn số ở cột **Tồn kho** để mở **Nhập xuất kho**. Chọn nhập hoặc xuất, điền số lượng và lý do rồi nhấn **Lưu biến động kho**. Lịch sử ghi số lượng thay đổi, thời điểm và mã đơn nếu biến động phát sinh từ việc đặt hoặc hủy đơn. Dùng **Xem thêm lịch sử** để mở các biến động cũ.

### Quản lý mã ưu đãi

1. Vào **Ưu đãi** → **Tạo mã ưu đãi**, nhập mã và chọn giảm theo phần trăm hoặc số tiền. Có thể đặt tiền hàng tối thiểu, giới hạn lượt dùng và ngày hết hạn theo giờ Việt Nam.
2. Trên cửa hàng, nhập mã trong giỏ rồi nhấn **Áp dụng** để xem tổng tiền. Nếu giỏ hàng thay đổi, áp dụng lại mã hoặc bỏ mã trước khi xác nhận đơn.
3. Kiểm tra mức giảm trong chi tiết đơn ở trang quản trị. Lượt dùng được tính khi đơn được tạo và được trả lại khi đơn bị hủy. Ngưỡng miễn phí vận chuyển tính theo tiền hàng trước khi giảm.

### Đặt, tra cứu và xử lý đơn

1. Trên cửa hàng, chọn sản phẩm còn hàng, thêm vào **Giỏ hàng**, rồi nhấn **Tiến hành đặt hàng**. Khi thử bản demo, dùng thông tin mẫu, chẳng hạn số điện thoại `0900000000` và địa chỉ `12 Đường Mẫu, Phường Mẫu`.
2. Nhấn **Xác nhận đặt hàng** và lưu mã bắt đầu bằng `LA-`. Phí vận chuyển hiện là 25.000 ₫ và được miễn khi tiền hàng từ 399.000 ₫. Hệ thống trừ tồn ngay khi lưu đơn.
3. Chọn **Tra cứu đơn hàng** trên cửa hàng. Nhập mã đơn và số điện thoại đã dùng khi đặt. Nếu mất phản hồi lúc đặt, mở lại giỏ và chọn **Kiểm tra đơn trước** để tìm đơn đã lưu.
4. Trong trang quản trị, mở **Đơn hàng** → **Xử lý đơn**. Tại **Cập nhật trạng thái**, chọn trạng thái tiếp theo và nhấn **Lưu trạng thái**. Lịch sử cập nhật hiển thị trong chi tiết đơn và màn hình tra cứu.

| Trạng thái hiện tại | Có thể chuyển sang |
|---|---|
| Chờ xác nhận | Đã xác nhận hoặc Đã hủy |
| Đã xác nhận | Đang giao hoặc Đã hủy |
| Đang giao | Hoàn tất hoặc Đã hủy |
| Hoàn tất, Đã hủy | Trạng thái kết thúc |

Hủy đơn sẽ hoàn số lượng trong đơn về kho. Với đơn **Đang giao**, chỉ chọn **Đã hủy** sau khi hàng đã quay về kho.

Trên cửa hàng, dùng **Danh mục** hoặc ô tìm kiếm để lọc sản phẩm. Có thể lọc hàng đang giảm giá và sắp xếp theo đánh giá. Nhấn **Sao chép liên kết** để gửi danh mục kèm bộ lọc. Trang chủ hiển thị **Đã xem gần đây** trên trình duyệt đang sử dụng. Chọn **So sánh** trên hai hoặc ba sản phẩm để đối chiếu thông tin. Nút **Tư vấn AI** mở trợ lý gợi ý theo danh mục, loại da và mức giá.

## Phát triển và kiểm thử trên Windows

Dùng Node.js 24 trở lên. Các ví dụ dùng `npm.cmd` để chạy trực tiếp từ PowerShell. Docker và chế độ phát triển trên máy có dữ liệu riêng theo mặc định.

**Cửa sổ PowerShell 1 · Backend và trang quản trị**

Từ thư mục gốc, chạy các lệnh sau. Lệnh build tạo `backend/dist-admin/` để Express phục vụ trang quản trị.

```powershell
Set-Location backend
npm.cmd ci
if (-not (Test-Path -LiteralPath .env)) { Copy-Item .env.example .env }
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

**Cửa sổ PowerShell 2 · Cửa hàng**

Mở cửa sổ này tại thư mục gốc.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Mở `http://localhost:3000/`. Vite chuyển `/api`, `/media` và `/admin/` tới Express ở `http://127.0.0.1:4000`. Có thể mở trực tiếp trang quản trị tại `http://localhost:4000/admin/`.

- Sửa `frontend/src/` để phát triển cửa hàng với Vite. Sau khi sửa `backend/admin/`, chạy lại `npm.cmd run build` trong `backend` rồi tải lại trang quản trị.
- Để chạy API bằng lệnh thông thường của dự án, dùng `npm.cmd start` trong `backend`. Dùng `npm.cmd run dev` khi cần Node tự khởi động lại sau thay đổi mã.
- Để xem bản build cửa hàng, chạy `npm.cmd run build` rồi `npm.cmd run preview` trong `frontend`. Giữ backend chạy và dừng phiên Vite dev nếu đang chiếm cổng 3000.
- Nếu đổi `PORT` trong `backend/.env`, đặt `$env:BACKEND_URL = 'http://127.0.0.1:4001'` trong cửa sổ chạy Vite, thay `4001` bằng cổng backend thực tế rồi khởi động lại Vite. Nếu đổi địa chỉ cửa hàng, cập nhật `STOREFRONT_URL` để nút **Xem cửa hàng** trên trang quản trị dẫn đúng nơi.

### Vị trí sửa mã

| Đường dẫn | Phần phụ trách |
|---|---|
| [frontend/src/](frontend/src/) | Cửa hàng, bộ lọc, giỏ hàng, trợ lý và tra cứu đơn |
| [backend/admin/](backend/admin/) | Giao diện quản trị, biểu mẫu sản phẩm và cập nhật đơn |
| [backend/src/orders/](backend/src/orders/) · [backend/src/products/](backend/src/products/) · [backend/src/promotions/](backend/src/promotions/) | API và nghiệp vụ đơn hàng, sản phẩm, kho và ưu đãi |
| [backend/src/admin/](backend/src/admin/) · [backend/src/app.js](backend/src/app.js) | Xác thực quản trị và đăng ký các tuyến API |
| [backend/src/database/](backend/src/database/) | SQLite, migration, biến động tồn kho, sao lưu và khôi phục |
| [shared/commerce.js](shared/commerce.js) · [shared/api.js](shared/api.js) | Phí và giới hạn giỏ, trạng thái đơn, định dạng và hàm gọi API dùng chung |
| [backend/test/](backend/test/) | Kiểm thử API, đơn hàng, tồn kho, phiên đăng nhập và migration |

Thay đổi phí giao hàng hoặc giới hạn giỏ trong `shared/commerce.js`. Khi chỉnh lược đồ SQLite, thêm migration vào `backend/src/database/migrations.js` và kiểm tra lại bằng `npm.cmd test`. Bộ kiểm thử dùng cơ sở dữ liệu tạm riêng.

### Giao diện Tailwind CSS

Đặt utility class trực tiếp trong JSX. Kiểu chữ và bảng màu dùng chung nằm ở [shared/theme.css](shared/theme.css). Nút và trường nhập sử dụng các chuỗi utility dùng chung trong [shared/ui-styles.js](shared/ui-styles.js). Hai tệp `style.css` khai báo Tailwind, theme và nguồn JSX mà Vite cần quét.

Bố cục mặc định dành cho màn hình nhỏ. Dùng `sm:`, `md:`, `lg:` và `xl:` khi có thêm không gian. Danh sách quản trị dùng container query để chuyển từ thẻ sang bảng theo chiều rộng vùng chứa. [Hướng dẫn bố cục responsive của Tailwind](https://tailwindcss.com/docs/responsive-design)

### Chọn tệp cấu hình

| Chế độ chạy | Nơi đặt cấu hình |
|---|---|
| Docker Compose | `.env` tại thư mục gốc. Compose dùng tệp này để nội suy cấu hình và truyền các biến đã khai báo cho container |
| Node chạy trực tiếp | `backend/.env`. Các lệnh `start`, `dev`, `backup` và `restore` của backend đọc tệp này |
| Vite trên máy | Đặt `BACKEND_URL` hoặc `PREVIEW_HOST` trong môi trường của terminal chạy frontend nếu cần đổi proxy hoặc thêm tên máy được phép truy cập |

`DEMO_MODE=true` bật chế độ demo. `SEED_DEMO=true` nạp sản phẩm mẫu khi bảng sản phẩm trống. Khi để trống `SEED_DEMO`, backend dùng giá trị của `DEMO_MODE`. Có thể đặt `OPENAI_API_KEY` và `OPENAI_MODEL` trong tệp cấu hình tương ứng. Mặc định mô hình là `gpt-4o-mini`. Khi thiếu khóa hoặc dịch vụ gặp lỗi, trợ lý lọc và gợi ý từ danh mục cửa hàng.

## Dữ liệu, sao lưu và khôi phục

- **Docker** lưu SQLite và ảnh tải lên trong volume `store-data` của từng Compose project, được gắn tại `/app/data` trong backend. Giữ cùng tên project để tiếp tục dùng volume đó.
- **Chạy local** từ `backend/` lưu ở `backend/data/` theo mặc định. Dùng `DATA_DIR` để chỉ định thư mục khác.
- Backend tự chạy migration lúc khởi động. Đơn từ phiên bản cũ được đưa về **Chờ xác nhận** vì phiên bản đó chưa có trạng thái đơn. Giá và số lượng trên đơn đã tạo được giữ nguyên.

### Sao lưu Docker

Chạy từ thư mục gốc khi backend đang hoạt động. Ví dụ sau tạo một thư mục mới cho mỗi lần sao lưu rồi chép bản sao từ container về máy.

```powershell
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$remoteBackup = "/app/data/backups/$stamp"
$localBackup = "./backups/$stamp"
New-Item -ItemType Directory -Force ./backups | Out-Null
docker compose exec -T backend npm run backup -- $remoteBackup
if ($LASTEXITCODE -ne 0) { throw 'Tạo bản sao lưu thất bại.' }
docker compose cp "backend:$remoteBackup" $localBackup
if ($LASTEXITCODE -ne 0) { throw 'Chép bản sao lưu về máy thất bại.' }
Test-Path -LiteralPath "$localBackup/.complete"
```

Kết quả cuối cần là `True`. Giữ cả thư mục chứa `store.sqlite`, `uploads/` và `.complete`. Bản sao bỏ các phiên đăng nhập quản trị, vì vậy quản trị viên cần đăng nhập lại sau khi khôi phục. Lưu bản sao bên ngoài máy chủ để có thể khôi phục khi mất máy hoặc mất volume.

Thông báo `.env not found. Continuing without it.` trong lệnh sao lưu hoặc khôi phục bằng Docker là bình thường. Compose truyền cấu hình cho container qua biến môi trường.

### Khôi phục thử sang volume mới

Trong cùng cửa sổ PowerShell, `$localBackup` là đường dẫn từ bước sao lưu. Nếu mở cửa sổ mới, đặt biến này thành đường dẫn đến thư mục bản sao muốn dùng. Chọn một tên project chưa từng khởi động để volume đích còn trống. Chọn cổng đang rảnh cho bản khôi phục.

```powershell
$backupPath = (Resolve-Path -LiteralPath $localBackup).Path
$restoreProject = "la-beauty-restore-$(Get-Date -Format 'yyyyMMddHHmmss')"
$env:WEB_PORT = '3001'
docker compose -p $restoreProject run --rm --no-deps --build --volume "${backupPath}:/restore:ro" backend npm run restore -- /restore
if ($LASTEXITCODE -ne 0) { throw 'Khôi phục dữ liệu thất bại.' }
docker compose -p $restoreProject up --build -d --wait
Invoke-RestMethod 'http://localhost:3001/api/health'
```

Mở `http://localhost:3001/admin/` để đối chiếu sản phẩm, ảnh và đơn đã khôi phục. Khi kiểm tra xong, dừng project bằng `docker compose -p $restoreProject down`. Dùng cửa sổ PowerShell riêng cho ví dụ này để biến `WEB_PORT` chỉ ảnh hưởng phiên thử.

Khi sao lưu project production, dùng cùng tên project và cùng cặp tệp `-f compose.yaml -f compose.production.yaml` như lúc khởi động. Nếu đưa bản khôi phục vào vận hành, chạy project đích với cùng tệp production và cấu hình HTTPS cho cổng đích.

### Dữ liệu khi chạy local

Để sao lưu SQLite của bản phát triển, chạy `npm.cmd run backup` trong `backend/`. Lệnh in đường dẫn bản sao và mặc định lưu dưới `backups/` trong thư mục dữ liệu. Để khôi phục thử, mở PowerShell khác tại `backend/`, đặt `$env:DATA_DIR` thành một đường dẫn trống rồi chạy `npm.cmd run restore -- "<đường-dẫn-bản-sao>"`. Dùng cùng cửa sổ nếu muốn khởi động backend với dữ liệu vừa khôi phục.

## Triển khai bằng HTTPS

1. Tạo `.env` ở thư mục gốc từ [mẫu cấu hình](.env.example). Đặt `ADMIN_PASSWORD` riêng dài từ 12 ký tự và `SESSION_SECRET` ngẫu nhiên dài từ 32 ký tự. Giữ `WEB_BIND=127.0.0.1` nếu reverse proxy HTTPS chạy trên cùng máy.
2. Cấu hình một reverse proxy HTTPS trỏ toàn bộ đường dẫn của website tới cổng `WEB_PORT` trên host. Proxy ở biên cần đặt `X-Forwarded-For` theo địa chỉ khách. Tệp production cấu hình backend tin cậy hai lớp proxy, gồm proxy HTTPS phía ngoài và Nginx trong Compose.
3. Khởi động với tệp production. Ví dụ dùng project `la-beauty-prod` để có volume riêng. Khi nâng cấp một cửa hàng đang chạy, dùng tên project hiện tại và sao lưu trước khi build lại.

```powershell
docker compose -p la-beauty-prod -f compose.yaml -f compose.production.yaml config --quiet
docker compose -p la-beauty-prod -f compose.yaml -f compose.production.yaml up --build -d --wait
docker compose -p la-beauty-prod -f compose.yaml -f compose.production.yaml ps
```

Mở `/admin/` qua tên miền HTTPS. Tệp production bật cookie Secure, tắt chế độ demo và tắt nạp sản phẩm mẫu. Nếu tái sử dụng một volume đã có dữ liệu demo thì dữ liệu đó vẫn tồn tại.

Để build image riêng, dùng thư mục gốc làm build context để Docker lấy được `shared/`.

```powershell
docker build -f frontend/Dockerfile -t la-beauty-frontend .
docker build -f backend/Dockerfile -t la-beauty-backend .
```

## Khắc phục sự cố

| Dấu hiệu | Cách kiểm tra |
|---|---|
| `docker` không được nhận diện hoặc báo lỗi kết nối engine | Mở Docker Desktop, đợi engine sẵn sàng, mở lại PowerShell rồi chạy `docker version` và `docker compose version`. |
| `up --wait` báo dịch vụ không khỏe | Chạy `docker compose ps` và `docker compose logs --tail 100 backend frontend` trong đúng Compose project. Kiểm tra `/api/health` qua cổng web đã cấu hình. |
| Cổng 3000 đã được dùng | Với Docker, đổi `WEB_PORT` trong `.env` ở gốc. Với Vite, chạy `npm.cmd run dev -- --port 3001` trong `frontend`. Dùng địa chỉ và cổng mới để truy cập. |
| Trang `/admin/` trả về 404 khi chạy local | Chạy `npm.cmd run build` trong `backend`, kiểm tra có `backend/dist-admin/index.html`, rồi tải lại `/admin/`. |
| Build local báo Windows Application Control chặn Rollup | Dùng bản build qua Docker Desktop để chạy dự án. |
| Đăng nhập được ở demo nhưng gặp lỗi trên production | Mở trang qua HTTPS và kiểm tra giá trị `ADMIN_PASSWORD`, `SESSION_SECRET` cùng tệp Compose production đang dùng. |
| Cửa hàng trống | Kiểm tra `/api/catalog` và trạng thái **Đang bán** của sản phẩm. Tạo sản phẩm trong quản trị nếu dùng volume mới với chế độ production. |
| Lệnh khôi phục yêu cầu thư mục dữ liệu trống | Chọn Compose project mới. Giữ project và volume hiện tại để truy xuất dữ liệu gốc. |

Nếu Docker Desktop đã chạy nhưng `docker` vẫn thiếu trong `PATH`, đoạn lệnh sau tìm Docker CLI ở các vị trí cài đặt phổ biến và thêm vào cửa sổ PowerShell hiện tại.

```powershell
$dockerBin = @(
    (Join-Path $env:ProgramFiles 'Docker\Docker\resources\bin')
    (Join-Path $env:LOCALAPPDATA 'Programs\DockerDesktop\resources\bin')
) | Where-Object { Test-Path -LiteralPath (Join-Path $_ 'docker.exe') } | Select-Object -First 1
if ($dockerBin) { $env:Path = "$dockerBin;$env:Path" }
docker compose version
```
