export const categories = [
  { id: 'cleansing', name: 'Làm sạch', image: '/media/cleanser.webp' },
  { id: 'serum', name: 'Tinh chất', image: '/media/serum.webp' },
  { id: 'sun', name: 'Chống nắng', image: '/media/sunscreen.webp' },
  { id: 'moisture', name: 'Dưỡng ẩm', image: '/media/moisturizer.webp' },
  { id: 'makeup', name: 'Trang điểm', image: '/media/tint.webp' },
  { id: 'body', name: 'Cơ thể & tóc', image: '/media/shampoo.webp' },
]

const entries = [
  ['LA-001','Sữa rửa mặt dịu nhẹ pH 5.5','Lá Lab','cleansing',149000,189000,28,'cleanser','150 ml','da nhạy cảm, da dầu, làm sạch nhẹ','Gel tạo bọt nhẹ, giúp rửa sạch dầu thừa và bụi bẩn. Dùng trên da ẩm rồi rửa lại với nước.'],
  ['LA-002','Tinh chất Vitamin C 10% làm sáng','Mộc An','serum',329000,420000,23,'serum','30 ml','da xỉn màu, vitamin c, làm sáng','Tinh chất Vitamin C 10% dành cho bước dưỡng sáng. Bắt đầu với tần suất thấp và dùng kem chống nắng vào ban ngày.'],
  ['LA-003','Kem chống nắng Daily Shade SPF50','Lá Lab','sun',259000,320000,35,'sunscreen','50 ml','da dầu, kem chống nắng, spf50, không bóng','Kem chống nắng phổ rộng với kết cấu mỏng nhẹ. Thoa đủ lượng và thoa lại theo hướng dẫn trên bao bì.'],
  ['LA-004','Kem dưỡng phục hồi Oat & Ceramide','Mộc An','moisture',289000,359000,19,'moisturizer','50 g','da khô, da nhạy cảm, cấp ẩm, ceramide','Kem dưỡng với yến mạch và ceramide, phù hợp cho bước khóa ẩm sau tinh chất.'],
  ['LA-005','Son tint bóng Dewy Rose','Mây Studio','makeup',195000,239000,26,'tint','4.5 g','son tint, trang điểm, màu hồng','Son tint sắc hồng dịu và lớp bóng mỏng. Tán nhẹ một lớp để có màu tự nhiên.'],
  ['LA-006','Dầu gội thảo mộc Rosemary & Mint','Lá Lab','body',219000,279000,16,'shampoo','350 ml','dầu gội, tóc, làm sạch','Dầu gội hương hương thảo và bạc hà, cho cảm giác thoáng nhẹ sau khi gội.'],
  ['LA-007','Nước cân bằng da Lavender Calm','Mộc An','moisture',189000,0,12,'toner','120 ml','da khô, cấp ẩm, toner','Nước cân bằng kết cấu nhẹ dùng sau bước làm sạch và trước kem dưỡng.'],
  ['LA-008','Nước tẩy trang Rose Micellar','Lá Lab','cleansing',175000,209000,18,'micellar','250 ml','da nhạy cảm, tẩy trang, làm sạch','Nước tẩy trang dành cho bước làm sạch bụi bẩn, kem chống nắng và lớp trang điểm nhẹ.'],
  ['LA-009','Phấn nước Soft Veil Cushion','Mây Studio','makeup',369000,0,8,'cushion','15 g','cushion, trang điểm, nền mỏng','Phấn nước cho lớp nền mỏng, có thể dặm nhiều lớp ở vùng cần che phủ thêm.'],
  ['LA-010','Sữa dưỡng thể Shea Soft','Mộc An','body',239000,289000,14,'lotion','250 ml','da khô, dưỡng thể, cấp ẩm','Sữa dưỡng thể bơ hạt mỡ, phù hợp cho vùng da khô như khuỷu tay và đầu gối.'],
  ['LA-011','Mascara Lift & Define','Mây Studio','makeup',159000,0,0,'mascara','8 ml','mascara, trang điểm, mắt','Mascara đầu chải mảnh giúp tách từng sợi mi.'],
  ['LA-012','Mặt nạ giấy Lavender Moist','Lá Lab','moisture',49000,65000,41,'mask','25 ml','da khô, cấp ẩm, mặt nạ','Mặt nạ giấy cấp ẩm cho bước chăm sóc sau khi làm sạch da.'],
]

export const seedProducts = entries.map(([sku, name, brand, category, price, originalPrice, stock, image, size, tags, description], index) => ({
  sku, name, brand, category, price, originalPrice, stock, image: '/media/' + image + '.webp',
  size, tags, description, active: true, featured: index < 5, rating: [4.9, 4.8, 4.9, 4.8, 4.7][index % 5],
}))
