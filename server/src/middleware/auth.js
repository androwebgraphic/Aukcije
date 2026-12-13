import { prisma } from '../prisma.js';
export async function requireAuth(req, res, next) {
if (!req.session.korisnikId) {

return res.status(401).json({ success: false, message: 'Potrebna je prijava' });
}
const korisnik = await prisma.korisnik.findUnique({
where: { id: req.session.korisnikId },
select: { id: true, email: true, ime: true, uloga: true, aktivan: true },
});
if (!korisnik || !korisnik.aktivan) {
return req.session.destroy(() =>
res.status(401).json({ success: false, message: 'Sesija je istekla' })
);
}
req.korisnik = korisnik;
next();
}
export function requireAdmin(req, res, next) {
if (req.korisnik?.uloga !== 'ADMIN') {
return res.status(403).json({ success: false, message: 'Samo administrator' });
}
next();
}