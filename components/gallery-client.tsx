"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";

type FileItem = {
	name: string;
	url: string;
	largeUrl: string;
};

type Props = {
	files: FileItem[];
};

const PAGE_SIZE = 20;

export default function GalleryClient({ files }: Props) {
	const router = useRouter();
	const searchParams = useSearchParams();

	// 🌟 Lấy số trang từ URL Query (?page=X), mặc định là 1 nếu không có
	const currentPageFromUrl = Number(searchParams.get("page")) || 1;

	const [previewIndex, setPreviewIndex] = useState<number>(-1);
	const [rotation, setRotation] = useState(0);
	const [zoom, setZoom] = useState(1);
	const [originX, setOriginX] = useState("50%");
	const [originY, setOriginY] = useState("50%");
	const [isDragging, setIsDragging] = useState(false);
	const [position, setPosition] = useState({ x: 0, y: 0 });
	const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

	const totalPages = Math.ceil(files.length / PAGE_SIZE);

	// 🌟 Hàm thay đổi trang và đẩy số trang mới lên thanh địa chỉ URL
	const handlePageChange = (newPage: number) => {
		if (newPage < 1 || newPage > totalPages) return;

		const params = new URLSearchParams(searchParams.toString());
		params.set("page", newPage.toString());

		router.push(`?${params.toString()}`, { scroll: false });
	};

	const currentFiles = useMemo(() => {
		const start = (currentPageFromUrl - 1) * PAGE_SIZE;
		return files.slice(start, start + PAGE_SIZE);
	}, [files, currentPageFromUrl]);

	const activeFile = useMemo(() => {
		if (previewIndex >= 0 && previewIndex < files.length) {
			return files[previewIndex];
		}
		return null;
	}, [files, previewIndex]);

	const handlePreview = (file: FileItem) => {
		const originalIndex = files.findIndex((f) => f.name === file.name);
		setPreviewIndex(originalIndex);
		setRotation(0);
		setZoom(1);
		setPosition({ x: 0, y: 0 });
	};

	const goToPrevImage = () => {
		if (previewIndex > 0) {
			setPreviewIndex((prev) => prev - 1);
			setRotation(0);
			setZoom(1);
			setPosition({ x: 0, y: 0 });
		}
	};

	const goToNextImage = () => {
		if (previewIndex < files.length - 1) {
			setPreviewIndex((prev) => prev + 1);
			setRotation(0);
			setZoom(1);
			setPosition({ x: 0, y: 0 });
		}
	};

	useEffect(() => {
		if (previewIndex !== -1) {
			document.body.style.overflow = "hidden";
		} else {
			document.body.style.overflow = "";
		}
		return () => {
			document.body.style.overflow = "";
		};
	}, [previewIndex]);

	useEffect(() => {
		if (previewIndex === -1) return;

		const handleKeydown = (e: KeyboardEvent) => {
			if (e.key === "Escape") setPreviewIndex(-1);
			if (e.key === "ArrowLeft") goToPrevImage();
			if (e.key === "ArrowRight") goToNextImage();
		};

		window.addEventListener("keydown", handleKeydown);
		return () => window.removeEventListener("keydown", handleKeydown);
	}, [previewIndex]);

	return (
		<div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-24">
			{/* Header */}
			<div className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100 dark:bg-slate-900/80 dark:border-slate-800 shadow-sm">
				<div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6">
					<div>
						<h1 className="text-3xl font-extrabold bg-gradient-to-r from-indigo-600 to-pink-600 bg-clip-text text-transparent">
							📷 Masonry Gallery
						</h1>
						<p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-wider">
							{files.length} Images loaded • Pinterest Style
						</p>
					</div>
				</div>
			</div>

			{/* Main Container */}
			<div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-8">
				{/* CẤU TRÚC MASONRY LAYOUT CHÍNH */}
				<div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4">
					{currentFiles.map((file) => (
						<div
							key={file.name}
							className="break-inside-avoid group relative flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-sm hover:shadow-xl border border-slate-100 dark:border-slate-800 transition-all duration-300"
						>
							<button
								onClick={() => handlePreview(file)}
								className="relative block w-full overflow-hidden cursor-zoom-in"
							>
								<Image
									src={file.url}
									alt={file.name}
									width={400}
									height={600}
									unoptimized
									loading="eager"
									style={{ width: "100%", height: "auto" }}
									className="object-contain bg-slate-100 dark:bg-slate-800 transition-transform duration-500 group-hover:scale-[1.02]"
								/>
								<div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center">
									<div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
										<span className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm text-slate-800 dark:text-white font-bold text-xs px-4 py-2 rounded-full shadow-md">
											Preview
										</span>
									</div>
								</div>
							</button>

							<div className="p-3 flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border-t border-slate-50 dark:border-slate-800">
								<p
									className="truncate text-xs font-semibold text-slate-700 dark:text-slate-300 flex-1"
									title={file.name}
								>
									{file.name}
								</p>
								<a
									href={`/api/download/${encodeURIComponent(file.name)}`}
									className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
									title="Download Original"
								>
									<svg
										className="w-4 h-4"
										fill="none"
										stroke="currentColor"
										viewBox="0 0 24 24"
									>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2}
											d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
										/>
									</svg>
								</a>
							</div>
						</div>
					))}
				</div>

				{/* Floating Vertical Pagination Bar */}
				{totalPages > 1 && (
					<div className="fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-xl backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/90 md:flex">
						<button
							disabled={currentPageFromUrl === 1}
							onClick={() => handlePageChange(currentPageFromUrl - 1)}
							className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-all active:scale-95"
						>
							<svg
								className="h-4 w-4"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth={2.5}
									d="M5 15l7-7 7 7"
								/>
							</svg>
						</button>

						<div className="h-[1px] w-5 bg-slate-200 dark:bg-slate-700 my-0.5" />

						<div className="flex flex-col gap-1 max-h-[40vh] overflow-y-auto pr-0.5 scrollbar-none">
							{Array.from({ length: totalPages }, (_, i) => i + 1)
								.slice(
									Math.max(0, currentPageFromUrl - 5),
									Math.min(totalPages, currentPageFromUrl + 4),
								)
								.map((p) => (
									<button
										key={p}
										onClick={() => handlePageChange(p)}
										className={`h-8 w-8 text-xs font-bold rounded-xl transition-all active:scale-95 ${
											currentPageFromUrl === p
												? "bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-600/20"
												: "bg-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
										}`}
									>
										{p}
									</button>
								))}
						</div>

						<div className="h-[1px] w-5 bg-slate-200 dark:bg-slate-700 my-0.5" />

						<button
							disabled={currentPageFromUrl === totalPages}
							onClick={() => handlePageChange(currentPageFromUrl + 1)}
							className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-all active:scale-95"
						>
							<svg
								className="h-4 w-4"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth={2.5}
									d="M19 9l-7 7-7-7"
								/>
							</svg>
						</button>

						<span className="text-[9px] font-bold text-slate-400 mt-0.5">
							{currentPageFromUrl}/{totalPages}
						</span>
					</div>
				)}
			</div>

			{/* Enhanced Preview Modal */}
			{activeFile && (
				<div
					className="fixed inset-0 z-50 w-full flex flex-col items-center justify-center bg-black/95 backdrop-blur-sm"
					onClick={() => setPreviewIndex(-1)}
				>
					<div
						className="relative w-full h-full flex items-center justify-center p-4"
						onClick={(e) => e.stopPropagation()}
					>
						<button
							onClick={() => setPreviewIndex(-1)}
							className="absolute top-6 right-6 z-50 text-white/70 hover:text-white bg-black/40 hover:bg-black/60 rounded-full p-3 transition-all duration-200 backdrop-blur-md border border-white/10"
						>
							<svg
								className="w-6 h-6"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth={2.5}
									d="M6 18L18 6M6 6l12 12"
								/>
							</svg>
						</button>

						<div className="absolute top-6 left-6 z-50 pointer-events-none hidden sm:block max-w-md bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-white">
							<p
								className="text-sm font-bold truncate"
								title={activeFile.name}
							>
								{activeFile.name}
							</p>
							<p className="text-xs text-white/60 mt-0.5">
								Xem lớn (Thư mục Large) • {previewIndex + 1} /{" "}
								{files.length}
							</p>
						</div>

						<button
							onClick={goToPrevImage}
							disabled={previewIndex === 0}
							className="absolute left-6 top-1/2 -translate-y-1/2 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-black/40 text-white/70 hover:text-white hover:bg-black/60 border border-white/10 backdrop-blur-md disabled:opacity-0 disabled:pointer-events-none transition-all active:scale-95 shadow-xl"
						>
							<svg
								className="h-6 w-6"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth={2.5}
									d="M15 19l-7-7 7-7"
								/>
							</svg>
						</button>

						<button
							onClick={goToNextImage}
							disabled={previewIndex === files.length - 1}
							className="absolute right-6 top-1/2 -translate-y-1/2 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-black/40 text-white/70 hover:text-white hover:bg-black/60 border border-white/10 backdrop-blur-md disabled:opacity-0 disabled:pointer-events-none transition-all active:scale-95 shadow-xl"
						>
							<svg
								className="h-6 w-6"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth={2.5}
									d="M9 5l7 7-7 7"
								/>
							</svg>
						</button>

						{/* Khung hiển thị ảnh zoom + pan */}
						<div
							className={`w-full h-full flex items-center justify-center select-none overflow-hidden ${
								zoom > 1
									? isDragging
										? "cursor-grabbing"
										: "cursor-grab"
									: "cursor-zoom-in"
							}`}
							onWheel={(e) => {
								const rect = e.currentTarget.getBoundingClientRect();
								const x = ((e.clientX - rect.left) / rect.width) * 100;
								const y = ((e.clientY - rect.top) / rect.height) * 100;

								if (position.x === 0 && position.y === 0) {
									setOriginX(`${x}%`);
									setOriginY(`${y}%`);
								}

								const delta = e.deltaY > 0 ? -0.2 : 0.2;
								setZoom((z) => {
									const newZoom = Math.max(
										0.5,
										Math.min(6, z + delta),
									);
									if (newZoom <= 1) setPosition({ x: 0, y: 0 });
									return newZoom;
								});
							}}
							onMouseDown={(e) => {
								if (zoom <= 1) return;
								setIsDragging(true);
								setDragStart({
									x: e.clientX - position.x,
									y: e.clientY - position.y,
								});
							}}
							onMouseMove={(e) => {
								if (!isDragging || zoom <= 1) return;
								setPosition({
									x: e.clientX - dragStart.x,
									y: e.clientY - dragStart.y,
								});
							}}
							onMouseUp={() => setIsDragging(false)}
							onMouseLeave={() => setIsDragging(false)}
						>
							<div
								style={{
									transformOrigin: `${originX} ${originY}`,
									transform: `translate(${position.x}px, ${position.y}px) rotate(${rotation}deg) scale(${zoom})`,
								}}
								className={`max-w-[90vw] max-h-[85vh] flex items-center justify-center will-change-transform ${
									isDragging
										? "transition-none"
										: "transition-transform duration-150 ease-out"
								}`}
							>
								<Image
									src={activeFile.largeUrl}
									alt={activeFile.name}
									width={1200}
									height={1200}
									unoptimized
									loading="eager"
									priority
									className="object-contain pointer-events-none rounded-sm shadow-2xl"
									style={{
										width: "100%",
										height: "auto",
										maxWidth: "100%",
										maxHeight: "85vh",
									}}
								/>
							</div>
						</div>

						{/* Thanh Dock điều khiển nổi */}
						<div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 sm:gap-2 bg-black/60 dark:bg-slate-900/80 border border-white/10 backdrop-blur-lg px-4 py-2.5 rounded-full shadow-2xl max-w-[95vw] overflow-x-auto scrollbar-none">
							<button
								onClick={() => setRotation((r) => (r - 90) % 360)}
								className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
							>
								<svg
									className="w-4 h-4"
									fill="none"
									stroke="currentColor"
									viewBox="0 0 24 24"
								>
									<path
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth={2}
										d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.334 4z"
									/>
									<path
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth={2}
										d="M4 12a8 8 0 018-8v4"
									/>
								</svg>
							</button>
							<button
								onClick={() => setRotation((r) => (r + 90) % 360)}
								className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors border-r border-white/10 pr-3"
							>
								<svg
									className="w-4 h-4"
									fill="none"
									stroke="currentColor"
									viewBox="0 0 24 24"
								>
									<path
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth={2}
										d="M11.934 11.2a1 1 0 010 1.6l-5.334 4A1 1 0 015 16V8a1 1 0 011.6-.8l5.334 4z"
									/>
									<path
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth={2}
										d="M20 12a8 8 0 00-8-8v4"
									/>
								</svg>
							</button>

							<button
								onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}
								disabled={zoom <= 0.5}
								className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-20 transition-colors"
							>
								<svg
									className="w-4 h-4"
									fill="none"
									stroke="currentColor"
									viewBox="0 0 24 24"
								>
									<path
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth={2.5}
										d="M20 12H4"
									/>
								</svg>
							</button>
							<div className="text-xs font-bold text-white/90 px-1 w-12 text-center select-none tracking-tighter">
								{(zoom * 100).toFixed(0)}%
							</div>
							<button
								onClick={() => setZoom((z) => Math.min(5, z + 0.2))}
								disabled={zoom >= 5}
								className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-20 transition-colors"
							>
								<svg
									className="w-4 h-4"
									fill="none"
									stroke="currentColor"
									viewBox="0 0 24 24"
								>
									<path
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth={2.5}
										d="M12 4v16m8-8H4"
									/>
								</svg>
							</button>

							<button
								onClick={() => {
									setZoom(1);
									setRotation(0);
									setOriginX("50%");
									setOriginY("50%");
									setPosition({ x: 0, y: 0 });
								}}
								className="text-[11px] font-bold text-white/70 hover:text-white hover:bg-white/10 px-2.5 py-1.5 rounded-full transition-all border-l border-white/10 ml-1"
							>
								Reset
							</button>

							<a
								href={`/api/download/${encodeURIComponent(activeFile.name)}`}
								className="ml-2 bg-white text-black hover:bg-white/90 text-xs font-bold px-4 py-2 rounded-full shadow-md transition-all active:scale-95 flex items-center gap-1.5"
							>
								<svg
									className="w-3.5 h-3.5"
									fill="none"
									stroke="currentColor"
									viewBox="0 0 24 24"
								>
									<path
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth={2.5}
										d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
									/>
								</svg>
								<span className="hidden sm:inline">Tải về</span>
							</a>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
