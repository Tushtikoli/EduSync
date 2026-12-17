import { useState } from "react";
import { useStored } from "./CampusExtras";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const COLORS = ["#FFC93C", "#40D9C6", "#C6F432"];
const blank = { day: "Monday", start: "09:00", end: "10:00", subject: "", teacher: "", room: "" };

export default function AdminTimetable() {
  const [who, setWho] = useState("Students");
  const [dept, setDept] = useState("BSc IT");
  const [sem, setSem] = useState("5");
  const [f, setF] = useState(blank);
  const [rows, setRows] = useStored("es-admin-tt", []);
  const student = who === "Students";
  const shown = rows.filter(r => r.who === who && r.dept === dept && (!student || r.sem === sem));
  const tabs = (list, value, set) => list.map(x => (
    <button key={x} className={`es-btn ${x === value ? "on" : ""}`} onClick={() => set(x)}>{x}</button>
  ));
  const field = (k, type, ph) => (
    <input className="es-input" type={type} placeholder={ph} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />
  );
  const add = () => {
    if (!f.subject.trim() || !f.teacher.trim() || f.end <= f.start) return alert("Add subject, teacher and a valid time.");
    setRows([...rows, { ...f, who, dept, sem, id: Date.now() }]);
    setF({ ...f, subject: "", room: "" });
  };
  return (
    <div>
      <h1>Timetable</h1>
      <div className="es-row">{tabs(["Students", "Teachers"], who, setWho)}</div>
      <div className="es-row">
        {tabs(["BSc IT", "BCom"], dept, setDept)}
        {student && (
          <select className="es-input" value={sem} onChange={e => setSem(e.target.value)}>
            {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={String(n)}>Semester {n}</option>)}
          </select>
        )}
      </div>
      <div className="es-card es-row" style={{ background: "#FFC93C" }}>
        <select className="es-input" value={f.day} onChange={e => setF({ ...f, day: e.target.value })}>
          {DAYS.map(d => <option key={d}>{d}</option>)}
        </select>
        {field("start", "time")}{field("end", "time")}
        {field("subject", "text", "Subject")}{field("teacher", "text", "Teacher")}{field("room", "text", "Room")}
        <button className="es-btn on" onClick={add}>Add class</button>
      </div>
      <div className="es-grid">
        {DAYS.map(d => (
          <div key={d}>
            <div className="es-card" style={{ background: "#6C4DFF", color: "#fff", textAlign: "center", padding: 10 }}>{d}</div>
            {shown.filter(r => r.day === d).sort((a, b) => a.start.localeCompare(b.start)).map((r, i) => (
              <div className="es-card" key={r.id} style={{ background: COLORS[i % 3], marginTop: 14 }}>
                {r.start} - {r.end}<br /><b>{r.subject}</b><br />{r.teacher}, {r.room}<br />
                <button className="es-btn" onClick={() => setRows(rows.filter(x => x.id !== r.id))}>Delete</button>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
