import React, { useState, useRef, useEffect } from "react";
import { Rnd } from "react-rnd";
import { IoCloudUploadOutline } from "react-icons/io5";

const Uploads = () => {
  const [box, setBox] = useState({
    x: 100,
    y: 80,
    width: 220,
    height: 160,
  });

  const [selected, setSelected] = useState(false);
  const [mainImage, setMainImage] = useState(null);
  const [bgImage, setBgImage] = useState(null);
  const [bgImageUrl, setBgImageUrl] = useState(null);
  const [mainImageUrl, setMainImageUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [format, setFormat] = useState("");
  const [downloading, setDownloading] = useState(false);

  const bgInputRef = useRef(null);
  const mainImageInputRef = useRef(null);
  const clickTimeRef = useRef(0);
  const containerRef = useRef(null);

  /* ================= FETCH SAVED DATA ================= */
  useEffect(() => {
    fetchSavedData();
  }, []);

  const fetchSavedData = async () => {
    try {
      const response = await fetch("http://localhost:8000/api/image");
      const images = await response.json();

      const bgImg = images.find((img) => img.type === "background");
      const dragImg = images.find((img) => img.type === "draggable");

      if (bgImg) {
        setBgImageUrl(bgImg.imageUrl);
      }

      if (dragImg) {
        setMainImageUrl(dragImg.imageUrl);
        setBox({
          x: dragImg.x || 100,
          y: dragImg.y || 80,
          width: dragImg.width || 220,
          height: dragImg.height || 160,
        });
      }

      setLoading(false);
    } catch (err) {
      console.error("Failed to fetch saved data", err);
      setLoading(false);
    }
  };

  /* ================= API FUNCTIONS ================= */

  const saveBackground = async (file) => {
    try {
      await fetch("http://localhost:8000/api/image/delete-background", {
        method: "DELETE",
      });
    } catch (err) {
      console.error("Delete background failed", err);
    }

    const formData = new FormData();
    formData.append("image", file);
    formData.append("type", "background");

    try {
      const response = await fetch("http://localhost:8000/api/image/save", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      setBgImageUrl(data.data.imageUrl);
    } catch (err) {
      console.error("Background upload failed", err);
    }
  };

  const saveDraggable = async (position = null) => {
    if (!mainImage && !mainImageUrl) return;

    const formData = new FormData();

    if (mainImage instanceof File) {
      formData.append("image", mainImage);
    }

    formData.append("type", "draggable");
    formData.append("x", position?.x || box.x);
    formData.append("y", position?.y || box.y);
    formData.append("width", position?.width || box.width);
    formData.append("height", position?.height || box.height);

    try {
      const response = await fetch("http://localhost:8000/api/image/save", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (data.data.imageUrl && data.data.imageUrl !== mainImageUrl) {
        setMainImageUrl(data.data.imageUrl);
      }
    } catch (err) {
      console.error("Draggable save failed", err);
    }
  };

  /* ================= DOUBLE CLICK HANDLER ================= */
  const handleImageClick = (e) => {
    e.stopPropagation();

    const now = Date.now();
    const timeDiff = now - clickTimeRef.current;

    if (timeDiff < 300) {
      mainImageInputRef.current.click();
    } else {
      setSelected(true);
    }

    clickTimeRef.current = now;
  };

  /* ================= DOWNLOAD HANDLER ================= */
  const handleDownload = async () => {
    if (!bgImageUrl && !mainImageUrl) {
      alert("Please upload at least background or resize image");
      return;
    }

    // Check if format is selected
    if (!format || format === "") {
      alert("Please select image format");
      return;
    }

    setDownloading(true);

    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      // Container dimensions
      const containerWidth = containerRef.current.offsetWidth;
      const containerHeight = containerRef.current.offsetHeight;

      canvas.width = containerWidth;
      canvas.height = containerHeight;

      // Draw background image
      if (bgImageUrl) {
        const bgImg = new Image();
        bgImg.crossOrigin = "anonymous";
        bgImg.src = `http://localhost:8000${bgImageUrl}`;

        await new Promise((resolve) => {
          bgImg.onload = () => {
            ctx.drawImage(bgImg, 0, 0, containerWidth, containerHeight);
            resolve();
          };
        });
      }

      // Draw resize image at exact position
      if (mainImageUrl) {
        const mainImg = new Image();
        mainImg.crossOrigin = "anonymous";
        mainImg.src = `http://localhost:8000${mainImageUrl}`;

        await new Promise((resolve) => {
          mainImg.onload = () => {
            ctx.drawImage(mainImg, box.x, box.y, box.width, box.height);
            resolve();
          };
        });
      }

      // Download canvas as image
      canvas.toBlob(
        (blob) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;

          // Set filename based on format
          const formatExt = format.startsWith(".") ? format : `.${format}`;
          link.download = `canvas-image-${Date.now()}${formatExt}`;

          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);

          setDownloading(false);
        },
        `image/${format.replace(".", "")}`,
      );
    } catch (err) {
      console.error("Download failed", err);
      setDownloading(false);
      alert("Download failed: " + err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        Loading...
      </div>
    );
  }

  return (
    <div
      className="flex w-full justify-center items-center h-screen bg-white"
      onClick={() => setSelected(false)}
    >
      <div className="flex w-2/5 flex-col h-[80vh] gap-4">
        {/* Image Container - Middle */}
        <div className="flex-1 flex justify-center items-center">
          <div
            ref={containerRef}
            className="w-full h-full bg-red-500 relative overflow-hidden rounded-lg cursor-pointer"
            onClick={(e) => {
              if (
                e.target === containerRef.current ||
                (e.target.tagName === "IMG" && e.target.alt === "background")
              ) {
                bgInputRef.current.value = "";
                bgInputRef.current.click();
              }
            }}
          >
            {/* Background Image */}
            {bgImageUrl && (
              <img
                src={`http://localhost:8000${bgImageUrl}`}
                className="absolute inset-0 w-full h-full object-cover cursor-pointer"
                alt="background"
                onClick={() => {
                  setSelected(false);
                  bgInputRef.current.value = "";
                  bgInputRef.current.click();
                }}
              />
            )}

            {/* Center Upload Label */}
            {!mainImageUrl && !mainImage && (
              <label
                htmlFor="mainImage"
                className="absolute inset-0 m-auto w-2/4 h-[40vh] bg-black/40 
                         flex justify-center items-center cursor-pointer z-10 rounded-lg"
                onClick={(e) => e.stopPropagation()}
              >
                <IoCloudUploadOutline className="w-20 h-20 text-white" />
                <input
                  type="file"
                  id="mainImage"
                  accept="image/*"
                  hidden
                  onClick={(e) => {
                    e.target.value = "";
                  }}
                  onChange={(e) => {
                    if (e.target.files[0]) {
                      setMainImage(e.target.files[0]);
                      setTimeout(() => saveDraggable(), 100);
                    }
                  }}
                />
              </label>
            )}

            {/* Draggable + Resizable Image */}
            {(mainImageUrl || mainImage) && (
              <Rnd
                size={{ width: box.width, height: box.height }}
                position={{ x: box.x, y: box.y }}
                bounds="parent"
                onDragStop={(e, d) => {
                  const newBox = { ...box, x: d.x, y: d.y };
                  setBox(newBox);
                  saveDraggable(newBox);
                }}
                onResizeStop={(e, dir, ref, delta, pos) => {
                  const newBox = {
                    width: ref.offsetWidth,
                    height: ref.offsetHeight,
                    x: pos.x,
                    y: pos.y,
                  };
                  setBox(newBox);
                  saveDraggable(newBox);
                }}
                onClick={handleImageClick}
                className={`absolute z-20 cursor-pointer ${
                  selected ? "border border-dotted border-blue-500" : ""
                }`}
              >
                <div
                  style={{
                    backgroundImage: `url('${
                      mainImage
                        ? URL.createObjectURL(mainImage)
                        : `http://localhost:8000${mainImageUrl}`
                    }')`,
                    backgroundSize: "contain",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                  }}
                  className="w-full h-full pointer-events-none"
                />
              </Rnd>
            )}

            {/* Hidden input for background */}
            <input
              ref={bgInputRef}
              type="file"
              accept="image/*"
              hidden
              onClick={(e) => {
                e.target.value = "";
              }}
              onChange={(e) => {
                if (e.target.files[0]) {
                  setBgImage(e.target.files[0]);
                  saveBackground(e.target.files[0]);
                }
              }}
            />

            {/* Hidden input for main image replacement */}
            <input
              ref={mainImageInputRef}
              type="file"
              accept="image/*"
              hidden
              onClick={(e) => {
                e.target.value = "";
              }}
              onChange={(e) => {
                if (e.target.files[0]) {
                  setMainImage(e.target.files[0]);
                  setSelected(false);
                  setTimeout(() => saveDraggable(), 100);
                }
              }}
            />
          </div>
        </div>

        {/* Select Dropdown - Bottom */}
        <div className="flex justify-center pb-4 gap-6">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="bg-green-600 text-white px-10 py-2 rounded-xl cursor-pointer hover:bg-green-700 disabled:bg-gray-400"
          >
            {downloading ? "Downloading..." : "Download"}
          </button>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg bg-green-600 text-white cursor-pointer"
          >
            <option value="">Select Format</option>
            <option value="png">PNG</option>
            <option value="jpeg">JPEG</option>
            <option value="jpg">JPG</option>
            <option value="webp">WEBP</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default Uploads;
