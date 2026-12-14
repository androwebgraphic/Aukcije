import { ZodError } from 'zod';
export function errorHandler(err, req, res, next) {
if (err instanceof ZodError) {
const errors = {};
for (const issue of err.issues) {
const polje = issue.path[0] ?? 'opcenito';
if (!errors[polje]) errors[polje] = issue.message;
}
return res.status(400).json({ success: false, message: 'Neispravan unos', errors });
}
if (err.name === 'MulterError') {
const message =
err.code === 'LIMIT_FILE_SIZE'
? 'Slika je prevelika (najviše 5 MB)'
: 'Greška pri uploadu slike';
return res.status(400).json({ success: false, message });
}
if (err.code === 'P2002') {
return res.status(409).json({ success: false, message: 'Zapis s tim podatkom već postoji'
});
}
if (err.code === 'P2003') {
return res.status(400).json({ success: false, message: 'Povezani zapis ne postoji' });
}
if (err.code === 'P2025') {
return res.status(404).json({ success: false, message: 'Zapis nije pronađen' });
}
if (err.status) {
return res.status(err.status).json({ success: false, message: err.message });
}
console.error(err);
res.status(500).json({ success: false, message: 'Greška na serveru' });
}