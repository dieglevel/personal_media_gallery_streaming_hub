import GalleryClient from "@/components/gallery-client";
import fs from "fs/promises";
import Progress from "./Progress";
import { PUBLIC_FOLDER } from "@/constants/public-folder";
import path from "path";
import VideoPage from "./Video";
import { Suspense } from "react";

// Lấy tên thư mục gốc (Ví dụ: "RAW")
const SOURCE_NAME = path.basename(PUBLIC_FOLDER.RAW);

// Đường dẫn vật lý đến thư mục ảnh nhỏ trên Server
const THUMB_DIR = path.join(PUBLIC_FOLDER.GENERATED, SOURCE_NAME, "Small");

export default async function Page() {
	let files: string[] = [];

	try {
		// Đọc file từ thư mục ảnh nhỏ (Small)
		files = await fs.readdir(THUMB_DIR);
	} catch (error) {
		console.error(
			"Chưa tồn tại thư mục ảnh generated hoặc chưa nén ảnh:",
			error,
		);
	}

	// Lọc định dạng ảnh, sắp xếp và map dữ liệu chuẩn cho GalleryClient
	const images = files
		.filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
		.sort()
		.map((file) => ({
			name: file,
			// URL này cấp cho Grid hiển thị bên ngoài (Thư mục Small)
			url: `/api/image?size=small&name=${encodeURIComponent(file)}`,

			// URL này cấp riêng cho Modal xem chi tiết (Thư mục Large)
			largeUrl: `/api/image?size=large&name=${encodeURIComponent(file)}`,
		}));

	return (
		<div className="space-y-6">
			<Suspense fallback={null}>
				<Progress />
				<GalleryClient files={images} />
				<VideoPage />
			</Suspense>
		</div>
	);
}
