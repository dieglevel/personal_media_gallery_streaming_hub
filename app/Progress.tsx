"use client";

import { useEffect, useState } from "react";

// 1. Sửa lại Interface để khớp chính xác với API thực tế
interface StatusResponse {
	source: {
		folder: string;
		totalFiles: number;
		imageFiles: number;
	};
	destination: {
		base: string; // 👈 Khớp với "base" từ API
		large: number; // 👈 Đổi từ boolean sang number
		small: number; // 👈 Đổi từ boolean sang number
	};
	outputFolder: string;
}

interface ProcessResult {
	original: string;
	originalSize: string;
	largeSize?: string; // 👈 Khớp với API (đuôi Size)
	smallSize?: string; // 👈 Khớp với API (đuôi Size)
	status: string;
	error?: string;
}

interface ProcessResponse {
	message: string;
	outputFolder: string;
	largeFolder: string;
	smallFolder: string;
	summary: {
		totalSourceMB: string; // 👈 Khớp API
		totalDestKB: string; // 👈 Khớp API
		compressionRatio: string;
	};
	results: ProcessResult[];
}

export default function ProcessImagesPage() {
	const [status, setStatus] = useState<StatusResponse | null>(null);
	const [result, setResult] = useState<ProcessResponse | null>(null);
	const [loading, setLoading] = useState(false);

	const loadStatus = async () => {
		try {
			const res = await fetch("/api/process-images");
			if (res.ok) {
				const data = await res.json();
				console.log("Status data:", data);
				setStatus(data);
			}
		} catch (error) {
			console.error("Lỗi lấy trạng thái:", error);
		}
	};

	const processImages = async () => {
		setLoading(true);
		try {
			const res = await fetch("/api/process-images", {
				method: "POST",
			});

			const data = await res.json();
			setResult(data);

			// Cập nhật lại trạng thái thư mục sau khi nén thành công
			await loadStatus();
		} catch (error) {
			console.error("Lỗi xử lý ảnh:", error);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		// eslint-disable-next-line react-hooks/set-state-in-effect
		loadStatus();
	}, []);

	return (
		<div className="mx-auto max-w-7xl p-6">
			<h1 className="mb-6 text-3xl font-bold">Image Processing Dashboard</h1>

			<div className="grid gap-6 md:grid-cols-2">
				<div className="rounded-lg border p-4 shadow-sm bg-white">
					<h2 className="mb-4 text-xl font-semibold text-gray-800">
						Source Folder
					</h2>
					{status && (
						<div className="space-y-1 text-sm text-gray-600">
							<p>
								<b>Folder:</b>{" "}
								<span className="font-mono text-xs">
									{status.source.folder}
								</span>
							</p>
							<p>
								<b>Total Files:</b> {status.source.totalFiles}
							</p>
							<p>
								<b>Image Files:</b> {status.source.imageFiles}
							</p>
						</div>
					)}
				</div>

				<div className="rounded-lg border p-4 shadow-sm bg-white">
					<h2 className="mb-4 text-xl font-semibold text-gray-800">
						Destination Folder
					</h2>
					{status && (
						<div className="space-y-1 text-sm text-gray-600">
							<p>
								<b>Folder:</b>{" "}
								<span className="font-mono text-xs">
									{status.destination.base}
								</span>
							</p>
							<p>
								<b>Generated Files:</b>
							</p>
							<p className="inline-flex gap-4">
								<span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs font-medium">
									{status.destination.large} large
								</span>
								<span className="bg-green-50 text-green-700 px-2 py-0.5 rounded text-xs font-medium">
									{status.destination.small} small
								</span>
							</p>
						</div>
					)}
				</div>
			</div>

			<div className="mt-6">
				<button
					onClick={processImages}
					disabled={loading}
					className="rounded bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
				>
					{loading ? "Đang xử lý..." : "Bắt đầu xử lý ảnh"}
				</button>
			</div>

			{result && (
				<>
					<div className="mt-8 rounded-lg border border-green-200 bg-green-50 p-5 text-green-900">
						<h2 className="mb-4 text-xl font-semibold">Tổng kết</h2>
						<div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
							<div>
								<p className="text-xs text-green-700 uppercase font-semibold">
									Số ảnh xử lý
								</p>
								<p className="text-2xl font-bold">
									{result.results.length}
								</p>
							</div>
							<div>
								<p className="text-xs text-green-700 uppercase font-semibold">
									Dung lượng gốc
								</p>
								<p className="text-2xl font-bold">
									{result.summary.totalSourceMB} MB
								</p>
							</div>
							<div>
								<p className="text-xs text-green-700 uppercase font-semibold">
									Dung lượng sau xử lý
								</p>
								<p className="text-2xl font-bold">
									{(
										parseFloat(result.summary.totalDestKB) / 1024
									).toFixed(2)}{" "}
									MB
								</p>
							</div>
							<div>
								<p className="text-xs text-green-700 uppercase font-semibold">
									Tỷ lệ nén
								</p>
								<p className="text-2xl font-bold text-blue-600">
									{result.summary.compressionRatio}
								</p>
							</div>
						</div>
					</div>

					<div className="mt-8 overflow-auto rounded-lg border bg-white shadow-sm">
						<table className="w-full border-collapse text-left text-sm">
							<thead>
								<tr className="bg-gray-50 border-b text-gray-700 font-medium">
									<th className="p-3">File</th>
									<th className="p-3">Original</th>
									<th className="p-3">Large Size</th>
									<th className="p-3">Small Size</th>
									<th className="p-3 text-center">Status</th>
								</tr>
							</thead>
							<tbody className="divide-y text-gray-600">
								{result.results.map((item, index) => (
									<tr key={index} className="hover:bg-gray-50">
										<td className="p-3 font-medium text-gray-800 break-all">
											{item.original}
										</td>
										<td className="p-3 whitespace-nowrap">
											{item.originalSize}
										</td>
										<td className="p-3 whitespace-nowrap text-blue-600">
											{item.largeSize || "—"}
										</td>
										<td className="p-3 whitespace-nowrap text-green-600">
											{item.smallSize || "—"}
										</td>
										<td className="p-3 text-center text-lg">
											{item.status === "success" ? (
												<span title="Thành công">✅</span>
											) : (
												<span
													title={
														item.error || "Lỗi không xác định"
													}
												>
													❌
												</span>
											)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</>
			)}
		</div>
	);
}
