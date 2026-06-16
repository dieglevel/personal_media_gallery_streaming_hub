import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { PUBLIC_FOLDER } from "@/constants/public-folder";

export async function GET() {
	try {
		// 🌟 Sử dụng trực tiếp cấu hình thư mục RAW của bạn
		const videoDir = PUBLIC_FOLDER.RAW;

		if (!fs.existsSync(videoDir)) {
			return NextResponse.json([]);
		}

		const files = fs.readdirSync(videoDir);

		// Lọc ra các định dạng video phổ biến có trong thư mục RAW
		const videoExtensions = [".mp4", ".mkv", ".mov", ".avi", ".webm"];
		const videoFiles = files
			.filter((file) =>
				videoExtensions.includes(path.extname(file).toLowerCase()),
			)
			.map((file) => ({
				name: file,
				size:
					(
						fs.statSync(path.join(videoDir, file)).size /
						(1024 * 1024)
					).toFixed(1) + " MB",
			}));

		return NextResponse.json(videoFiles);
	} catch (error) {
		return NextResponse.json(
			{ error: "Không thể lấy danh sách video" },
			{ status: 500 },
		);
	}
}
