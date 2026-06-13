const net = require('net'), tls = require('tls');
const host = process.argv[2], port = 5432;
const user = 'neondb_owner', db = 'neondb';
const sock = net.connect(port, host);
let stage = 'ssl';
sock.setTimeout(15000);
sock.on('timeout', () => { console.log(host, '=> TIMEOUT'); process.exit(1); });
sock.on('error', e => { console.log(host, '=> NET ERROR', e.code); process.exit(1); });
sock.on('connect', () => {
  const b = Buffer.alloc(8); b.writeInt32BE(8,0); b.writeInt32BE(80877103,4); sock.write(b);
});
sock.once('data', d => {
  if (d[0] !== 0x53) { console.log(host, '=> server refused SSL:', String.fromCharCode(d[0])); process.exit(1); }
  const sec = tls.connect({ socket: sock, servername: host, rejectUnauthorized: false }, () => {
    // StartupMessage
    const params = `user\0${user}\0database\0${db}\0\0`;
    const buf = Buffer.alloc(4 + 4 + Buffer.byteLength(params));
    buf.writeInt32BE(buf.length, 0); buf.writeInt32BE(196608, 4); buf.write(params, 8);
    sec.write(buf);
  });
  sec.on('error', e => { console.log(host, '=> TLS ERROR', e.code || e.message); process.exit(1); });
  sec.once('data', r => {
    const t = String.fromCharCode(r[0]);
    if (t === 'R') console.log(host, '=> OK: reached Postgres auth (endpoint + SNI valid)');
    else if (t === 'E') console.log(host, '=> Postgres ERROR response:', r.slice(5).toString('utf8').replace(/\0/g,' ').trim());
    else console.log(host, '=> unexpected first byte:', t);
    process.exit(0);
  });
});
