import { useState } from "react";

export default function Upload() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();

    const formData = new FormData();
    formData.append("image", file);

    const res = await fetch("http://localhost:8000/process", {
      method: "POST",
      body: formData
    });

    const blob = await res.blob();
    setResult(URL.createObjectURL(blob));
  }

  return (
    <div>
      <h1>Upload Child Photo</h1>

      <form onSubmit={handleSubmit}>
        <input 
          type="file" 
          onChange={(e) => setFile(e.target.files[0])} 
        />
        <button type="submit">Generate Illustration</button>
      </form>

      {result && <img src={result} alt="result" />}
    </div>
  );
}
