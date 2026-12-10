import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as faceapi from "@vladmandic/face-api";
import DashboardLayout from "../../layouts/DashboardLayout";

const INK = "#1B1340";

const card = {
  background: "white",
  borderRadius: 30,
  padding: 24,
  border: "2.5px solid " + INK,
  boxShadow: "6px 6px 0 " + INK,
  maxWidth: 560,
};

const btn = {
  padding: "12px 26px",
  borderRadius: 999,
  border: "2.5px solid " + INK,
  boxShadow: "3px 3px 0 " + INK,
  fontWeight: 700,
  cursor: "pointer",
  fontFamily: "inherit",
  textDecoration: "none",
  color: INK,
};

const corner = (top, left) => ({
  position: "absolute",
  width: 34,
  height: 34,
  [top ? "top" : "bottom"]: 14,
  [left ? "left" : "right"]: 14,
  borderStyle: "solid",
  borderColor: "#C6F432",
  borderWidth: (top ? 4 : 0) + "px " + (left ? 0 : 4) + "px " + (top ? 0 : 4) + "px " + (left ? 4 : 0) + "px",
});

export default function FaceAttendance() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [msg, setMsg] = useState("Loading models...");
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);

  async function startCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    streamRef.current = stream;
    videoRef.current.srcObject = stream;
    setDone(false);
    setReady(true);
    setMsg("Camera ready. Look at camera.");
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  useEffect(() => {
    async function init() {
      await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
      await faceapi.nets.faceLandmark68Net.loadFromUri("/models");
      await faceapi.nets.faceRecognitionNet.loadFromUri("/models");
      await startCamera();
    }
    init().catch((e) => setMsg("Error: " + e.message));
    return () => stopCamera();
  }, []);

  async function getFace() {
    const r = await faceapi
      .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();
    return r ? r.descriptor : null;
  }

  async function enroll() {
    const d = await getFace();
    if (!d) return setMsg("No face. Look at camera.");
    localStorage.setItem("faceId", JSON.stringify(Array.from(d)));
    setMsg("Face saved.");
  }

  async function verify() {
    const saved = localStorage.getItem("faceId");
    if (!saved) return setMsg("Enroll face first.");
    const d = await getFace();
    if (!d) return setMsg("No face. Look at camera.");
    const dist = faceapi.euclideanDistance(d, new Float32Array(JSON.parse(saved)));
    if (dist < 0.5) {
      stopCamera();
      setReady(false);
      setDone(true);
      setMsg("Match. Attendance marked. Camera off.");
    } else {
      setMsg("No match. Try again.");
    }
  }

  return (
    <DashboardLayout role="student">
      <h1 style={{ fontSize: "2rem", margin: 0 }}>Face Attendance</h1>
      <p style={{ color: "rgba(27,19,64,0.7)", margin: "0.25rem 0 1.25rem", fontWeight: 500 }}>
        Enroll once. Then scan to mark attendance.
      </p>

      <div className="pop" style={card}>
        <div
          data-buddy="Look straight at camera. Good light helps. Enroll once, then scan each day."
          style={{
            display: done ? "none" : "block",
            position: "relative",
            borderRadius: 24,
            overflow: "hidden",
            background: "#1B1340",
            border: "2.5px solid " + INK,
            marginBottom: 16,
          }}
        >
          <video ref={videoRef} autoPlay muted playsInline style={{ width: "100%", display: "block" }} />
          <span style={corner(true, true)} />
          <span style={corner(true, false)} />
          <span style={corner(false, true)} />
          <span style={corner(false, false)} />
          {ready && (
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                height: 4,
                background: "#C6F432",
                boxShadow: "0 0 14px #C6F432",
                animation: "scan 2.2s ease-in-out infinite alternate",
              }}
            />
          )}
        </div>

        {done && (
          <div
            className="pop"
            style={{
              height: 130,
              borderRadius: 24,
              background: "#C6F432",
              border: "2.5px solid " + INK,
              color: INK,
              fontWeight: 700,
              fontFamily: "Fredoka, sans-serif",
              fontSize: "2rem",
              letterSpacing: "0.08em",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
            }}
          >
            PRESENT
          </div>
        )}

        <p style={{ fontWeight: 600, margin: "0 0 16px", background: "#FFE08A", border: "2px solid " + INK, borderRadius: 16, padding: "10px 14px" }}>
          {msg}
        </p>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {done ? (
            <button
              onClick={() => startCamera().catch((e) => setMsg("Error: " + e.message))}
              style={{ ...btn, background: "#111", color: "#fff" }}
            >
              Scan again
            </button>
          ) : (
            <>
              <button onClick={enroll} disabled={!ready} style={{ ...btn, background: "#FFC83D", opacity: ready ? 1 : 0.5 }}>
                Enroll my face
              </button>
              <button onClick={verify} disabled={!ready} style={{ ...btn, background: "#111", color: "#fff", opacity: ready ? 1 : 0.5 }}>
                Mark attendance
              </button>
            </>
          )}
          <Link to="/student/id" style={{ ...btn, background: "white", display: "inline-block" }}>
            My Digital ID
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}