"use client";

import { useState, useRef } from "react";

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [style, setStyle] = useState("Pixar");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  const cartoonStyles = ["Pixar", "Anime", "Disney", "Chibi", "Studio Ghibli", "Comic"];

  const handleSelectFile = (file) => {
    if (!file) return;
    setFile(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
  };

  const handleGenerate = async () => {
    if (!file) return;
    setLoading(true);

    const formData = new FormData();
    formData.append("image", file);
    formData.append("style", style); // pass style to API

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      setResult(data.output);
    } catch (err) {
      console.error(err);
      alert("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const clearAll = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    if (inputRef.current) inputRef.current.value = null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex flex-col items-center justify-start p-6">
      <h1 className="text-3xl font-bold mb-6">Create AI Cartoon Art</h1>

      {/* Upload */}
      <div className="bg-white shadow-lg rounded-xl p-6 w-full max-w-xl mb-6">
        <div className="mb-4">
          <label className="block font-medium mb-1">Select a photo</label>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleSelectFile(e.target.files[0])}
            className="border rounded px-3 py-2 w-full"
          />
        </div>

        {preview && (
          <div className="mb-4">
            <div className="text-sm text-slate-500 mb-1">Preview:</div>
            <img src={preview} alt="preview" className="w-full h-60 object-cover rounded-lg border" />
          </div>
        )}

        <div className="mb-4">
          <label className="block font-medium mb-1">Cartoon Style</label>
          <select
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            className="border rounded px-3 py-2 w-full"
          >
            {cartoonStyles.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleGenerate}
            disabled={!file || loading}
            className="flex-1 bg-indigo-600 text-white rounded-lg px-4 py-2 hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? "Generating..." : "Generate AI Art"}
          </button>

          <button
            onClick={clearAll}
            className="bg-gray-200 text-gray-700 rounded-lg px-4 py-2 hover:bg-gray-300"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Result */}
      {result && (
        <div className="bg-white shadow-lg rounded-xl p-6 w-full max-w-xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Result</h2>
            <a
              href={result}
              download="ai-cartoon.png"
              className="text-sm bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600"
            >
              Download
            </a>
          </div>
          <img src={result} alt="result" className="w-full h-80 object-contain rounded-lg border" />
        </div>
      )}
    </div>
  );
}
