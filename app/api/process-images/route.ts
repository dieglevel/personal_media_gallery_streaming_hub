import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import fs from "fs/promises";
import path from "path";
import { PUBLIC_FOLDER } from "@/constants/public-folder";
import os from "os";

const SOURCE_DIR = PUBLIC_FOLDER.RAW;
const DEST_DIR = PUBLIC_FOLDER.GENERATED;
const SOURCE_NAME = path.basename(SOURCE_DIR);

const IMAGE_SIZES = {
	// Bản Preview lớn: Rộng cố định 1200px, cao tự động theo ảnh gốc (không giới hạn 1200px)
	large: { width: 1200, height: undefined, quality: 80 },

	// Bản Thumbnail ngoài lưới: Rộng cố định 400px (rất chuẩn với độ rộng 1 cột Pinterest), cao tự động
	small: { width: 400, height: undefined, quality: 75 },
};
// Cấu hình Sharp tối ưu cho môi trường server sản phẩm
sharp.cache(false); // Tắt cache để giải phóng RAM ngay lập tức sau mỗi tấm ảnh
sharp.simd(true); // Bật SIMD giúp tăng tốc xử lý bằng phần cứng nếu CPU hỗ trợ

function isImageFile(filename: string): boolean {
	const imageExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
	return imageExtensions.includes(path.extname(filename).toLowerCase());
}

/**
 * Hàm xử lý ảnh cải tiến: Chỉ đọc file gốc 1 lần duy nhất, sau đó nhân bản (clone)
 */
async function processImageOptimized(
	inputPath: string,
	largeDir: string,
	smallDir: string,
	filename: string,
): Promise<void> {
	const nameWithoutExt = path.parse(filename).name;

	const pipeline = sharp(inputPath).rotate();
	const inputBuffer = await pipeline.toBuffer();

	await Promise.all([
		sharp(inputBuffer)
			// Sharp tự động tính toán height để giữ nguyên tỷ lệ dựa trên width: 1200
			.resize(IMAGE_SIZES.large.width, IMAGE_SIZES.large.height)
			.jpeg({ quality: IMAGE_SIZES.large.quality, mozjpeg: true })
			.toFile(path.join(largeDir, `${nameWithoutExt}.jpg`)),

		sharp(inputBuffer)
			// Sharp tự động tính toán height để giữ nguyên tỷ lệ dựa trên width: 400
			.resize(IMAGE_SIZES.small.width, IMAGE_SIZES.small.height)
			.jpeg({ quality: IMAGE_SIZES.small.quality, mozjpeg: true })
			.toFile(path.join(smallDir, `${nameWithoutExt}.jpg`)),
	]);
}
async function getFileStats(filePath: string) {
	const stats = await fs.stat(filePath);
	return {
		size: stats.size,
		sizeInKB: stats.size / 1024,
	};
}

/**
 * Hàm điều phối giới hạn số lượng tác vụ chạy đồng thời (Concurrency Limit)
 */
async function runWithLimit<T>(
	limit: number,
	items: any[],
	fn: (item: any) => Promise<T>,
): Promise<T[]> {
	const results: T[] = [];
	const executing: Promise<any>[] = [];

	for (const item of items) {
		const p = Promise.resolve().then(() => fn(item));
		results.push(p as any);

		if (limit <= items.length) {
			const e: Promise<any> = p.then(() =>
				executing.splice(executing.indexOf(e), 1),
			);
			executing.push(e);
			if (executing.length >= limit) {
				await Promise.race(executing);
			}
		}
	}
	return Promise.all(results);
}

export async function POST() {
	try {
		const OUTPUT_BASE = path.join(DEST_DIR, SOURCE_NAME);
		const LARGE_DIR = path.join(OUTPUT_BASE, "Large");
		const SMALL_DIR = path.join(OUTPUT_BASE, "Small");

		await fs.mkdir(LARGE_DIR, { recursive: true });
		await fs.mkdir(SMALL_DIR, { recursive: true });

		const files = await fs.readdir(SOURCE_DIR);
		const imageFiles = files.filter(isImageFile);

		if (imageFiles.length === 0) {
			return NextResponse.json(
				{ message: "No images found" },
				{ status: 404 },
			);
		}

		let totalSourceSize = 0;
		let totalDestSizeKB = 0;

		// Tự động tính số lượng tác vụ đồng thời dựa trên số CPU vật lý của máy (Ví dụ: 4 hoặc 8)
		const CONCURRENCY_LIMIT = Math.max(1, os.cpus().length);

		const taskWorker = async (filename: string) => {
			const inputPath = path.join(SOURCE_DIR, filename);

			try {
				const stats = await getFileStats(inputPath);
				totalSourceSize += stats.size;

				// Gọi hàm xử lý đã được tối ưu luồng đọc dữ liệu
				await processImageOptimized(
					inputPath,
					LARGE_DIR,
					SMALL_DIR,
					filename,
				);

				const name = path.parse(filename).name;
				const largeFile = path.join(LARGE_DIR, `${name}.JPG`);
				const smallFile = path.join(SMALL_DIR, `${name}.JPG`);

				const [largeStats, smallStats] = await Promise.all([
					getFileStats(largeFile),
					getFileStats(smallFile),
				]);

				totalDestSizeKB += largeStats.sizeInKB + smallStats.sizeInKB;

				return {
					original: filename,
					status: "success",
					originalSize: `${stats.sizeInKB.toFixed(2)} KB`,
					largeSize: `${largeStats.sizeInKB.toFixed(2)} KB`,
					smallSize: `${smallStats.sizeInKB.toFixed(2)} KB`,
				};
			} catch (error) {
				return {
					original: filename,
					status: "error",
					error: error instanceof Error ? error.message : "Unknown error",
				};
			}
		};

		// Chạy hàng đợi giới hạn số lượng xử lý đồng thời thay vì dùng Promise.all nguyên bản
		const results = await runWithLimit(
			CONCURRENCY_LIMIT,
			imageFiles,
			taskWorker,
		);

		const totalSourceSizeKB = totalSourceSize / 1024;
		const compressionRatio =
			totalSourceSizeKB > 0
				? ((totalSourceSizeKB - totalDestSizeKB) / totalSourceSizeKB) * 100
				: 0;

		return NextResponse.json({
			message: `Processed ${results.length} images`,
			outputFolder: SOURCE_NAME,
			largeFolder: LARGE_DIR,
			smallFolder: SMALL_DIR,
			summary: {
				totalSourceMB: (totalSourceSizeKB / 1024).toFixed(2),
				totalDestMB: (totalDestSizeKB / 1024).toFixed(2),
				compressionRatio: compressionRatio.toFixed(2) + "%",
			},
			results,
		});
	} catch (error) {
		return NextResponse.json(
			{
				error: "Processing failed",
				message: error instanceof Error ? error.message : "Unknown error",
			},
			{ status: 500 },
		);
	}
}

export async function GET() {
	try {
		const OUTPUT_BASE = path.join(DEST_DIR, SOURCE_NAME);
		const LARGE_DIR = path.join(OUTPUT_BASE, "Large");
		const SMALL_DIR = path.join(OUTPUT_BASE, "Small");

		const [sourceFiles, largeFiles, smallFiles] = await Promise.all([
			fs.readdir(SOURCE_DIR).catch(() => []),
			fs.readdir(LARGE_DIR).catch(() => []),
			fs.readdir(SMALL_DIR).catch(() => []),
		]);

		return NextResponse.json({
			source: {
				folder: SOURCE_DIR,
				totalFiles: sourceFiles.length,
				imageFiles: sourceFiles.filter(isImageFile).length,
			},
			destination: {
				base: OUTPUT_BASE,
				large: largeFiles.length,
				small: smallFiles.length,
			},
			outputFolder: SOURCE_NAME,
		});
	} catch (error) {
		return NextResponse.json(
			{
				error: "Status failed",
				message: error instanceof Error ? error.message : "Unknown error",
			},
			{ status: 500 },
		);
	}
}
