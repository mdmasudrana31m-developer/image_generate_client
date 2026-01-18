import React, { useState, useRef, useEffect } from "react";
import { Rnd } from "react-rnd";
import { IoCloudUploadOutline } from "react-icons/io5";

const Uploads = () => {
  // Use percentage for initial/default values to keep it safe on all screens
  const [box, setBox] = useState({
    x: 350,
    y: 270,
    width: 200,
    height: 200,
  });

  const [selected, setSelected] = useState(false);
  const [mainImage, setMainImage] = useState(null);
  const [bgImageUrl, setBgImageUrl] = useState(null);
  const [mainImageUrl, setMainImageUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [format, setFormat] = useState("");
  const [downloading, setDownloading] = useState(false);

  const bgInputRef = useRef(null);
  const mainImageInputRef = useRef(null);
  const containerRef = useRef(null);
  const clickTimeRef = useRef(0);

  /* ================= FETCH & SYNC DATA ================= */
  useEffect(() => {
    fetchSavedData();
  }, []);

  const fetchSavedData = async () => {
    try {
      const response = await fetch("http://localhost:8000/api/image");
      const images = await response.json();

      const bgImg = images.find((img) => img.type === "background");
      const dragImg = images.find((img) => img.type === "draggable");

      if (bgImg) setBgImageUrl(bgImg.imageUrl);

      if (dragImg) {
        setMainImageUrl(dragImg.imageUrl);

        // Safety check: ensure coordinates aren't lost on smaller screens
        const container = containerRef.current;
        let x = dragImg.x || 10;
        let y = dragImg.y || 10;
        let w = dragImg.width || 150;
        let h = dragImg.height || 150;

        if (container) {
          // If the saved X is greater than current container width, reset it to viewable area
          if (x + 50 > container.offsetWidth) x = 10;
          if (y + 50 > container.offsetHeight) y = 10;
        }

        setBox({ x, y, width: w, height: h });
      }

      setLoading(false);
    } catch (err) {
      console.error("Failed to fetch saved data", err);
      setLoading(false);
    }
  };

  /* ================= SAVE FUNCTIONS ================= */

  const saveBackground = async (file) => {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("type", "background");

    try {
      // Direct update instead of delete + save for better UX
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

  const saveDraggable = async (currentBox) => {
    const formData = new FormData();
    if (mainImage instanceof File) {
      formData.append("image", mainImage);
    }
    formData.append("type", "draggable");
    formData.append("x", currentBox.x);
    formData.append("y", currentBox.y);
    formData.append("width", currentBox.width);
    formData.append("height", currentBox.height);

    try {
      const response = await fetch("http://localhost:8000/api/image/save", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (data.data.imageUrl) setMainImageUrl(data.data.imageUrl);
    } catch (err) {
      console.error("Save failed", err);
    }
  };

  /* ================= HANDLERS ================= */

  const handleDownload = async () => {
    if (!format) return alert("Please select format");
    setDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const container = containerRef.current;

      canvas.width = container.offsetWidth;
      canvas.height = container.offsetHeight;

      // Helper to load image
      const loadImage = (src) =>
        new Promise((res) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.src = `http://localhost:8000${src}`;
          img.onload = () => res(img);
        });

      if (bgImageUrl) {
        const bg = await loadImage(bgImageUrl);
        ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
      }

      if (mainImageUrl) {
        const main = await loadImage(mainImageUrl);
        ctx.drawImage(main, box.x, box.y, box.width, box.height);
      }

      const link = document.createElement("a");
      link.download = `design-${Date.now()}.${format}`;
      link.href = canvas.toDataURL(`image/${format}`);
      link.click();
    } catch (e) {
      alert("Download error");
    } finally {
      setDownloading(false);
    }
  };

  if (loading)
    return (
      <div className="h-screen flex items-center justify-center font-bold">
        Loading Editor...
      </div>
    );

  return (
    <div
      className="min-h-screen w-full bg-slate-100 p-2 md:p-8 flex flex-col items-center"
      onClick={() => setSelected(false)}
    >
      {/* Container Box */}
      <div
        className="w-full max-w-4xl bg-white shadow-xl rounded-xl overflow-hidden relative flex flex-col"
        style={{ height: "calc(100vh - 180px)" }}
        onClick={() => setSelected(false)}
      >
        <div
          ref={containerRef}
          className="relative flex-1 w-full h-full bg-red-600 overflow-hidden"
        >
          {/* Background */}
          {bgImageUrl && (
            <img
              src={`http://localhost:8000${bgImageUrl}`}
              className="absolute inset-0 w-full h-full object-cover"
              alt="bg"
              onClick={() => bgInputRef.current.click()}
            />
          )}

          {/* Draggable & Resizable Element */}
          {(mainImageUrl || mainImage) && (
            <Rnd
              size={{ width: box.width, height: box.height }}
              position={{ x: box.x, y: box.y }}
              bounds="parent" // This keeps the image inside the container ALWAYS
              onDragStop={(e, d) => {
                const newPos = { ...box, x: d.x, y: d.y };
                setBox(newPos);
                saveDraggable(newPos);
              }}
              onResizeStop={(e, dir, ref, delta, pos) => {
                const newBox = {
                  x: pos.x,
                  y: pos.y,
                  width: parseInt(ref.style.width),
                  height: parseInt(ref.style.height),
                };
                setBox(newBox);
                saveDraggable(newBox);
              }}
              onClick={(e) => {
                e.stopPropagation();
                setSelected(true);
                const now = Date.now();
                if (now - clickTimeRef.current < 300)
                  mainImageInputRef.current.click();
                clickTimeRef.current = now;
              }}
              className={`z-20 ${selected ? "border-2 border-blue-500 ring-2 ring-blue-200" : ""}`}
            >
              <div
                className="w-full h-full"
                style={{
                  backgroundImage: `url('${mainImage ? URL.createObjectURL(mainImage) : `http://localhost:8000${mainImageUrl}`}')`,
                  backgroundSize: "contain",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "center",
                }}
              />
            </Rnd>
          )}

          {/* Upload Placeholder if empty */}
          {!mainImageUrl && !mainImage && (
            <div className="absolute inset-0 flex items-center justify-center">
              <button
                onClick={() => mainImageInputRef.current.click()}
                className="p-15 bg-white/80 rounded-full shadow-lg hover:scale-110 transition-transform"
              >
                <IoCloudUploadOutline size={50} className="text-blue-600" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Responsive Controls */}
      <div className="w-2/3 max-w-2xl mt-4 flex flex-col md:flex-row gap-3">
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          className="bg-white border-2 border-slate-300 p-3 rounded-lg font-semibold outline-none flex-1 md:flex-none md:w-48"
        >
          <option value="">Choose Format</option>
          <option value="png">PNG Image</option>
          <option value="jpeg">JPEG Image</option>
          <option value="webp">WEBP Image</option>
        </select>

        <button
          onClick={handleDownload}
          disabled={downloading}
          className="bg-blue-600 text-white p-3 px-8 rounded-lg font-bold shadow-lg hover:bg-blue-700 disabled:bg-slate-400 transition-colors flex-1"
        >
          {downloading ? "Preparing Download..." : "Download Design"}
        </button>
      </div>

      {/* Inputs */}
      <input
        ref={bgInputRef}
        type="file"
        hidden
        accept="image/*"
        onChange={(e) => saveBackground(e.target.files[0])}
      />
      <input
        ref={mainImageInputRef}
        type="file"
        hidden
        accept="image/*"
        onChange={(e) => {
          if (e.target.files[0]) {
            setMainImage(e.target.files[0]);
            // Logic to save after selection
            setTimeout(() => saveDraggable({ ...box }), 100);
          }
        }}
      />
    </div>
  );
};

export default Uploads;
