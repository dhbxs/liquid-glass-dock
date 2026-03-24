"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface DockConfig {
  bottomMargin: number; // 距底部像素
  dockHeight: number;
  borderRadius: number;
  dockWidth: number;
}

interface PhoneSize {
  width: number;
  height: number;
}

// 常见手机分辨率预设
const PRESETS = [
  { name: "iPhone 16 Pro Max", width: 430, height: 932 },
  { name: "iPhone 16 Pro", width: 393, height: 852 },
  { name: "iPhone 15 Pro Max", width: 430, height: 932 },
  { name: "Samsung S24 Ultra", width: 412, height: 915 },
  { name: "Xiaomi 14 Ultra", width: 432, height: 960 },
  { name: "自定义", width: 0, height: 0 },
];

export default function Home() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [phoneSize, setPhoneSize] = useState<PhoneSize>({
    width: 430,
    height: 932,
  });
  const [selectedPreset, setSelectedPreset] = useState<number>(0);
  const [config, setConfig] = useState<DockConfig>({
    bottomMargin: 20,
    dockHeight: 60,
    borderRadius: 26,
    dockWidth: Math.round(430 * 0.9), // 默认宽度为手机宽度的90%
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewPanelRef = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(1);

  // 计算预览缩放比例（基于真实手机尺寸）
  useEffect(() => {
    const updateScale = () => {
      if (!previewPanelRef.current) return;

      const panelRect = previewPanelRef.current.getBoundingClientRect();
      const padding = 64;
      const availableWidth = panelRect.width - padding;
      const availableHeight = panelRect.height - padding;

      const scaleX = availableWidth / phoneSize.width;
      const scaleY = availableHeight / phoneSize.height;

      const newScale = Math.min(scaleX, scaleY, 1);
      setPreviewScale(newScale);
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [phoneSize]);

  // 计算预览显示尺寸
  const displayWidth = Math.round(phoneSize.width * previewScale);
  const displayHeight = Math.round(phoneSize.height * previewScale);

  const loadImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setImageUrl(e.target?.result as string);
      setImageFile(file);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadImage(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) loadImage(file);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const updateConfig = (key: keyof DockConfig, value: number) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handlePresetChange = (index: number) => {
    setSelectedPreset(index);
    const preset = PRESETS[index];
    if (preset.width > 0) {
      const newWidth = preset.width;
      const newHeight = preset.height;
      setPhoneSize({ width: newWidth, height: newHeight });
      // 同步更新 dock 宽度为新宽度的 90%
      setConfig((prev) => ({ ...prev, dockWidth: Math.round(newWidth * 0.9) }));
    }
  };

  const handleCustomSize = (key: "width" | "height", value: string) => {
    const num = parseInt(value) || 0;
    setPhoneSize((prev) => ({ ...prev, [key]: num }));
    setSelectedPreset(PRESETS.length - 1);
  };

  const handleDownload = async () => {
    if (!imageFile && !imageUrl) return;
    setIsDownloading(true);

    try {
      const formData = new FormData();

      if (imageFile) {
        formData.append("image", imageFile);
      } else if (imageUrl) {
        const res = await fetch(imageUrl);
        const blob = await res.blob();
        formData.append("image", blob, "wallpaper.png");
      }

      // 使用用户指定的真实像素尺寸截图
      formData.append("width", String(phoneSize.width));
      formData.append("height", String(phoneSize.height));
      formData.append("dockHeight", String(config.dockHeight));
      formData.append("borderRadius", String(config.borderRadius));
      formData.append("bottomMargin", String(config.bottomMargin));
      formData.append("dockWidth", String(config.dockWidth));

      const response = await fetch("/api/render", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "渲染失败");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = "liquid-glass-dock-wallpaper.png";
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error: any) {
      alert("下载失败: " + error.message);
    } finally {
      setIsDownloading(false);
    }
  };

  const sliders = [
    {
      label: "距底部",
      key: "bottomMargin" as const,
      min: 10,
      max: 200,
      unit: "px",
    },
    {
      label: "高度",
      key: "dockHeight" as const,
      min: 40,
      max: phoneSize.width,
      unit: "px",
    },
    {
      label: "圆角",
      key: "borderRadius" as const,
      min: 10,
      max: phoneSize.width,
      unit: "px",
    },
    {
      label: "宽度",
      key: "dockWidth" as const,
      min: 100,
      max: phoneSize.width,
      unit: "px",
    },
  ];

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-100 overflow-hidden">
      {/* SVG Filter */}
      <svg
        style={{
          position: "absolute",
          width: 0,
          height: 0,
          overflow: "hidden",
        }}
      >
        <defs>
          <filter
            id="liquid_glass_filter"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            filterUnits="objectBoundingBox"
          >
            <feDisplacementMap scale="30" in="SourceGraphic" />
          </filter>
        </defs>
      </svg>

      {/* Left Panel */}
      <div className="w-full lg:w-80 xl:w-96 bg-white border-r border-gray-200 p-5 flex flex-col gap-4 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-gray-800">🫧 液态玻璃 Dock</h1>
          <p className="text-xs text-gray-400 mt-1">
            为安卓手机生成 iOS 液态玻璃壁纸
          </p>
        </div>

        {/* Phone Size */}
        <div>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            手机尺寸
          </h2>
          <select
            value={selectedPreset}
            onChange={(e) => handlePresetChange(parseInt(e.target.value))}
            className="w-full px-3 py-2 mb-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {PRESETS.map((preset, index) => (
              <option key={index} value={index}>
                {preset.name}
              </option>
            ))}
          </select>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs text-gray-500 mb-1 block">
                宽度 (px)
              </label>
              <input
                type="number"
                value={phoneSize.width}
                onChange={(e) => handleCustomSize("width", e.target.value)}
                min={100}
                max={2000}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex-1">
              <label className="text-xs text-gray-500 mb-1 block">
                高度 (px)
              </label>
              <input
                type="number"
                value={phoneSize.height}
                onChange={(e) => handleCustomSize("height", e.target.value)}
                min={100}
                max={3000}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2 text-center">
            {phoneSize.width} × {phoneSize.height} px | 缩放:{" "}
            {(previewScale * 100).toFixed(0)}%
          </p>
        </div>

        {/* Upload */}
        <div>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            上传壁纸
          </h2>
          <div
            className={`upload-zone ${isDragging ? "dragover" : ""}`}
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            {imageUrl ? (
              <div className="flex items-center gap-3">
                <img
                  src={imageUrl}
                  alt="preview"
                  className="w-10 h-10 object-cover rounded-lg"
                />
                <div className="text-left">
                  <p className="text-sm font-medium text-gray-700">已上传</p>
                  <p className="text-xs text-gray-400">点击更换图片</p>
                </div>
              </div>
            ) : (
              <div className="text-gray-400">
                <svg
                  className="w-8 h-8 mx-auto mb-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <p className="text-xs mb-1">点击或拖拽上传图片</p>
                <p className="text-xs">支持 JPG, PNG, WebP</p>
              </div>
            )}
          </div>
        </div>

        {/* Sliders */}
        <div>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Dock 样式
          </h2>
          <div className="flex flex-col gap-3">
            {sliders.map(({ label, key, min, max, unit }) => (
              <div key={key}>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm text-gray-600">{label}</label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={min}
                      max={max}
                      value={config[key] || 0}
                      onChange={(e) => {
                        let val = parseInt(e.target.value) || 0;
                        if (val < min) val = min;
                        if (val > max) val = max;
                        updateConfig(key, val);
                      }}
                      className="w-14 px-2 py-1 text-sm text-center border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-xs text-gray-400">{unit}</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={config[key] || 0}
                  onChange={(e) => updateConfig(key, parseInt(e.target.value))}
                  className="w-full h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-blue-500"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Download */}
        <div className="mt-auto">
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="w-full bg-blue-500 hover:bg-blue-600 active:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
          >
            {isDownloading ? (
              <>
                <svg
                  className="w-5 h-5 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                渲染中...
              </>
            ) : (
              <>
                <svg
                  className="w-5 h-5"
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
                下载 {phoneSize.width}×{phoneSize.height} PNG
              </>
            )}
          </button>
          <div className="flex items-center justify-center gap-3 mt-4 pt-3 border-t border-gray-100">
            <span className="text-xs text-gray-400">© 2026</span>
            <a
              href="https://blog.dhbxs.top"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-gray-500 hover:text-blue-500 transition-colors"
            >
              灯火不休时
            </a>
            <span className="text-gray-300">·</span>
            <a
              href="https://github.com/zhao-v"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-400 hover:text-gray-700 transition-colors"
              title="GitHub"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {/* Right Panel: Preview */}
      <div
        ref={previewPanelRef}
        className="flex-1 bg-gradient-to-br from-gray-200 to-gray-300 p-4 flex items-center justify-center overflow-hidden"
      >
        {/* 手机屏幕容器 - transform 缩放 */}
        <div
          className="relative"
          style={{
            width: phoneSize.width,
            height: phoneSize.height,
            transform: `scale(${previewScale})`,
            transformOrigin: "center center",
            border: `5px solid black`,
            borderRadius: 32,
          }}
        >
          {/* 内容层 */}
          <div
            className="preview-container"
            style={{
              position: "absolute",
              inset: "0",
              backgroundColor: "white",
              borderRadius: 32,
            }}
          >
            {/* Wallpaper */}
            {imageUrl ? (
              <img
                src={imageUrl}
                alt="wallpaper"
                crossOrigin="anonymous"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
              />
            ) : (
              <div className="w-full h-full bg-white flex flex-col items-center justify-center">
                <svg
                  className="w-16 h-16 text-gray-300 mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <p className="text-sm text-gray-400">上传壁纸预览效果</p>
              </div>
            )}

            {/* Dock */}
            <div
              className="dock-container"
              style={{
                bottom: config.bottomMargin,
                width: config.dockWidth,
              }}
            >
              <div
                className="liquid_glass-wrapper"
                style={{
                  ["--dock-height" as string]: `${config.dockHeight}px`,
                  ["--border-radius" as string]: `${config.borderRadius}px`,
                }}
              >
                <div className="liquid_glass-outer"></div>
                <div className="liquid_glass-cover"></div>
                <div className="liquid_glass-sharp"></div>
                <div className="liquid_glass-reflect"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
