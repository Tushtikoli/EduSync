import { useState } from "react";
import { useStored } from "./CampusExtras";

export default function Notices({ role }) {
  const [notices, setNotices] = useStored("es-notices", []);
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const canEdit = role === "admin" || role === "teacher";
  const add = () => {
    if (!title.trim()) return;
    const url = link.trim();
    setNotices([{ id: Date.now(), title: title.trim(), url: /^https?:\/\//i.test(url) ? url : "", by: role }, ...notices]);
    setTitle(""); setLink("");
  };
  return (
    <div>
      <h1>Notices</h1>
      {canEdit && (
        <div className="es-row">
          <input className="es-input" placeholder="Notice text" value={title} onChange={e => setTitle(e.target.value)} />
          <input className="es-input" placeholder="Link (https://...)" value={link} onChange={e => setLink(e.target.value)} />
          <button className="es-btn on" onClick={add}>Post notice</button>
        </div>
      )}
      {!notices.length && <p>No notices yet.</p>}
      {notices.map(n => (
        <div className="es-card es-row" key={n.id}>
          <b style={{ flex: 1 }}>{n.title}</b>
          {n.url && <a className="es-btn" href={n.url} target="_blank" rel="noreferrer">Open link</a>}
          {canEdit && <button className="es-btn" onClick={() => setNotices(notices.filter(x => x.id !== n.id))}>Remove</button>}
        </div>
      ))}
    </div>
  );
}
