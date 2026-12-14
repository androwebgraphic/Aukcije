import { useEffect, useRef, useState } from "react";
import PredmetiServices from "../../services/predmeti/PredmetiServices";
import KategorijeServices from "../../services/kategorije/KategorijeServices";
import OznakeServices from "../../services/oznake/OznakeServices";

import {
	Row,
	Col,
	Card,
	Button,
	Badge,
	Form,
	Carousel,
	Pagination,
	InputGroup,
	Modal,
} from "react-bootstrap";
import {
	Link,
	useNavigate,
	useParams,
	useSearchParams,
} from "react-router-dom";
import { RouteNames } from "../../constants";
import {
	FaEdit,
	FaHeart,
	FaPlus,
	FaRegHeart,
	FaSearch,
	FaTrash,
} from "react-icons/fa";
import { BsChevronDown, BsChevronUp } from "react-icons/bs";

import Heading from "../../components/UI/Heading";
import { motion } from "framer-motion";
import IkonaKategorije from "../../components/UI/IkonaKategorije";

import Odbrojavanje from "../../components/Odbrojavanje";
import PredmetKartica from "../../components/predmeti/PredmetKartica";
import useAuth from "../../hooks/useAuth";
import { smijeMijenjatiPredmet } from "../../utils/ovlasti";
import useModal from "../../hooks/useModal";
import useLoading from "../../hooks/useLoading";

function formatirajDatum(datumVrijednost) {
	if (!datumVrijednost) return "-";
	const datum = new Date(datumVrijednost);
	if (isNaN(datum.getTime())) return "-";

	return datum.toLocaleString("hr-HR", {
		dateStyle: "short",
		timeStyle: "short",
	});
}

function jeAukcijaZavrsena(datumZavrsetka, trenutak = Date.now()) {
	if (!datumZavrsetka) return false;
	const kraj = new Date(datumZavrsetka).getTime();
	return Number.isFinite(kraj) && kraj <= trenutak;
}

function OpisPredmeta({ tekst }) {
	const [prosireno, setProsireno] = useState(false);
	const [prelazi, setPrelazi] = useState(false);
	const tekstRef = useRef(null);
	const sadrzaj = (tekst || "").trim() || "Bez opisa.";

	const { showLoading, hideLoading, postaviNaslov } = useLoading();
	// Provjeri stvarno prelijevanje teksta (ne broj znakova), pa se "…"
	// prikazuje bez obzira na to koliko riječi opis ima ili koliko je kartica široka.

	useEffect(() => {
		postaviNaslov("Predmeti-Lista");
		const element = tekstRef.current;
		if (!element || prosireno) return;

		const provjeri = () => {
			setPrelazi(element.scrollHeight > element.clientHeight + 1);
		};

		provjeri();

		if (typeof ResizeObserver === "undefined") {
			window.addEventListener("resize", provjeri);
			return () => window.removeEventListener("resize", provjeri);
		}

		const observer = new ResizeObserver(provjeri);
		observer.observe(element);
		return () => observer.disconnect();
	}, [sadrzaj, prosireno]);

	const stilSkraceno = {
		display: "-webkit-box",
		WebkitLineClamp: 2,
		WebkitBoxOrient: "vertical",
		overflow: "hidden",
	};

	const mozeSeSiriti = prelazi || prosireno;

	return (
		<div className="position-relative">
			<Card.Text
				className="text-secondary small mb-1"
				title={sadrzaj}
				style={{
					minHeight: "3em",
					paddingRight: mozeSeSiriti ? "1.8rem" : undefined,
				}}>
				<span
					ref={tekstRef}
					role={prelazi && !prosireno ? "button" : undefined}
					tabIndex={prelazi && !prosireno ? 0 : undefined}
					onClick={() => {
						// Ako je korisnik označio tekst (npr. da ga kopira), ne širi opis.
						const oznaceno = window.getSelection();
						if (oznaceno && oznaceno.toString() !== "") return;
						if (prelazi && !prosireno) setProsireno(true);
					}}
					onKeyDown={(e) => {
						if (prelazi && !prosireno && (e.key === "Enter" || e.key === " ")) {
							e.preventDefault();
							setProsireno(true);
						}
					}}
					style={
						prosireno
							? { cursor: "default" }
							: { ...stilSkraceno, cursor: prelazi ? "pointer" : "default" }
					}>
					{sadrzaj}
				</span>
			</Card.Text>
			{mozeSeSiriti && (
				<Button
					type="button"
					variant="light"
					size="sm"
					className="position-absolute bottom-0 end-0 border rounded-circle d-inline-flex align-items-center justify-content-center p-0"
					style={{ width: "1.5rem", height: "1.5rem" }}
					onClick={() => setProsireno((v) => !v)}
					aria-expanded={prosireno}
					title={prosireno ? "Prikaži manje" : "Prikaži cijeli opis"}
					aria-label={prosireno ? "Prikaži manje" : "Prikaži cijeli opis"}>
					{prosireno ? (
						<BsChevronUp size={13} aria-hidden="true" />
					) : (
						<BsChevronDown size={13} aria-hidden="true" />
					)}
				</Button>
			)}
		</div>
	);
}

function dohvatiIzvorSlike(slikaItem) {
	if (!slikaItem) return "";
	const slika =
		typeof slikaItem === "object"
			? slikaItem.url || slikaItem.putanja || slikaItem.slika
			: slikaItem;

	if (typeof slika !== "string") return "";
	if (slika.startsWith("data:") || slika.startsWith("http") || slika.startsWith("/")) {
		return slika;
	}

	return `data:image/jpeg;base64,${slika}`;
}

export default function PredmetiList() {
	const { isLoggedIn, authUser, spremno } = useAuth();
	const [kategorije, setKategorije] = useState([]);
	const [oznake, setOznake] = useState([]);
	const [uvjetiPretrazivanja, setUvjetiPretrazivanja] = useState("");
	const [sortiranje, setSortiranje] = useState("naziv-asc");
	const [sada, setSada] = useState(() => Date.now());
	const [predmetiNaStranici, setPredmetiNaStranici] = useState([]);
	const [ukupnoStranica, setUkupnoStranica] = useState(1);
	const [ukupnoStavki, setUkupnoStavki] = useState(0);

	// Stanje za modal i ponudu
	const [showModal, setShowModal] = useState(false);
	const [odabraniPredmet, setOdabraniPredmet] = useState(null);
	const [iznosPonude, setIznosPonude] = useState(0);

	const [stranica, setStranica] = useState(1);
	const [velicinaStranice, setVelicinaStranice] = useState(6);

	const navigate = useNavigate();
	const params = useParams();
	const [searchParams] = useSearchParams();
	const kategorijaFilter = searchParams.get("kategorija");
	const { showLoading, hideLoading } = useLoading();
	const { showModal: otvoriPotvrdu } = useModal();
	//omiljeni predmeti
	const [omiljeniIds, setOmiljeniIds] = useState([]);

	useEffect(() => {
		if (!spremno) return;

		if (!authUser?.id) {
			setOmiljeniIds([]);
			return;
		}

		let otkazano = false;

		PredmetiServices.getOmiljene().then((odgovor) => {
			if (!otkazano && odgovor?.success) {
				setOmiljeniIds(
					(odgovor.data || []).map((p) => String(p.id || p.sifra)),
				);
			}
		});

		return () => {
			otkazano = true;
		};
	}, [spremno, authUser?.id]);

	useEffect(() => {
		setStranica(1);
	}, [params.id, kategorijaFilter]);

	useEffect(() => {
		requestAnimationFrame(() => {
			requestAnimationFrame(() => {
				window.scrollTo(0, 0);
			});
		});
	}, [stranica]);

	// Dok je stranica otvorena, povremeno provjeri je li koja aukcija završila.
	useEffect(() => {
		const interval = setInterval(() => setSada(Date.now()), 30000);
		return () => clearInterval(interval);
	}, []);

	useEffect(() => {
		async function ucitajSve() {
			try {
				showLoading();
				await Promise.all([ucitajKategorije(), ucitajOznake()]);
				hideLoading();
			} catch (error) {
				console.error("Greška pri inicijalnom učitavanju:", error);
			}
		}

		ucitajSve();
	}, []);

	async function ucitajPredmete() {
		try {
			const odgovor = await PredmetiServices.dohvatiStranicu(
				stranica,
				velicinaStranice,
				uvjetiPretrazivanja,
				{
					kategorija: params.id ?? kategorijaFilter,
					sort: sortiranje,
				},
			);

			setPredmetiNaStranici(odgovor.data || []);
			setUkupnoStranica(Math.max(1, odgovor.ukupnoStranica || 1));
			setUkupnoStavki(odgovor.ukupnoStavki || 0);
		} catch (error) {
			console.error("Greška pri dohvaćanju predmeta:", error);
		}
	}

	useEffect(() => {
		ucitajPredmete();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [
		stranica,
		velicinaStranice,
		uvjetiPretrazivanja,
		sortiranje,
		kategorijaFilter,
		params.id,
	]);

	async function ucitajKategorije() {
		try {
			const odgovor = await KategorijeServices.get();
			setKategorije(odgovor.data || odgovor);
		} catch (error) {
			console.error("Greška pri dohvaćanju kategorija:", error);
		}
	}

	async function ucitajOznake() {
		try {
			const odgovor = await OznakeServices.get();
			setOznake(odgovor.data || odgovor);
		} catch (error) {
			console.error("Greška pri dohvaćanju oznaka:", error);
		}
	}

	async function obrisi(predmetItem) {
		const identifikator =
			predmetItem.id || predmetItem.sifra || predmetItem.predmetId;

		if (!identifikator) {
			alert("Greška: Predmet nema definiran ID ni šifru!");
			return;
		}

		otvoriPotvrdu(
			`Želite li obrisati predmet "${predmetItem.naziv || ""}"?`,
			async () => {
				showLoading();
				try {
					await PredmetiServices.obrisi(identifikator);
					await ucitajPredmete();
				} catch (error) {
					console.error("Greška prilikom brisanja:", error);
					alert(
						"Brisanje predmeta nije uspjelo. Provjerite konzolu za detalje.",
					);
				} finally {
					hideLoading();
				}
			},
		);
	}

	function otvoriModalZaPonudu(predmet) {
		if (jeAukcijaZavrsena(predmet.zavrsava)) return;

		// Ponudu može dati samo prijavljeni korisnik (inače nemamo id ponuđača).
		if (!isLoggedIn) {
			navigate(RouteNames.LOGIRANJE);
			return;
		}

		setOdabraniPredmet(predmet);

		// Utvrđujemo trenutnu važeću cijenu (zadnja ponuda ako postoji, inače početna cijena)
		const imaPonuda =
			Array.isArray(predmet.ponude) && predmet.ponude.length > 0;
		const trenutnaCijena = imaPonuda
			? Number(predmet.ponude[predmet.ponude.length - 1].cijena)
			: Number(predmet.pocetnaCijena);

		setIznosPonude(trenutnaCijena + 1);
		setShowModal(true);
	}

	async function potvrdiPonudu() {
		if (!odabraniPredmet) return;

		const imaPonuda =
			Array.isArray(odabraniPredmet.ponude) &&
			odabraniPredmet.ponude.length > 0;
		const trenutnaCijena = imaPonuda
			? Number(odabraniPredmet.ponude[odabraniPredmet.ponude.length - 1].cijena)
			: Number(odabraniPredmet.pocetnaCijena);

		const minimalnaDozvoljenaCijena = trenutnaCijena + 1;

		if (Number(iznosPonude) < minimalnaDozvoljenaCijena) {
			alert(`Iznos ponude mora biti minimalno ${minimalnaDozvoljenaCijena} €.`);
			return;
		}

		try {
			const id = odabraniPredmet.id || odabraniPredmet.sifra;
			const odgovor = await PredmetiServices.dajPonudu(
				id,
				Math.round(Number(iznosPonude) * 100),
			);

			if (!odgovor?.success) {
				alert(odgovor?.message || "Ponuda nije prihvaćena.");
				return;
			}

			await ucitajPredmete();
			setShowModal(false);
			setOdabraniPredmet(null);
		} catch (error) {
			console.error("Greška prilikom slanja ponude:", error);
			alert("Slanje ponude nije uspjelo.");
		}
	}

	// Firestore auto-id-evi su stringovi, a memorija/localStorage koriste brojeve.
	// Zato se sve usporedbe rade kao stringovi — inače se kategorija iz Firestorea
	// nikad ne poveže s nazivom pa piše "Nepoznato" i filtrira 0 predmeta.
	function prikaziNazivKategorije(kategorijaVal) {
		if (!kategorijaVal) return "Nepoznato";
		if (typeof kategorijaVal === "object" && kategorijaVal.naziv) {
			return kategorijaVal.naziv;
		}
		const kategorija = kategorije.find(
			(s) => String(s.id) === String(kategorijaVal),
		);
		return kategorija ? kategorija.naziv : "Nepoznato";
	}

	function dohvatiIdKategorije(kategorijaVal) {
		if (
			kategorijaVal === null ||
			kategorijaVal === undefined ||
			kategorijaVal === ""
		)
			return null;
		if (typeof kategorijaVal === "object") {
			const id =
				kategorijaVal.id ??
				kategorijaVal.kategorijaId ??
				kategorijaVal.kategorija_id ??
				null;
			return id === null || id === undefined ? null : String(id);
		}
		return String(kategorijaVal);
	}

	function prikaziNazivOznake(oznakaItem) {
		if (!oznakaItem) return "Nepoznato";
		if (typeof oznakaItem === "object") {
			return oznakaItem.naziv || oznakaItem.name || JSON.stringify(oznakaItem);
		}
		const o = oznake.find(
			(item) =>
				String(item.id) === String(oznakaItem) ||
				String(item.sifra) === String(oznakaItem),
		);
		return o ? o.naziv : `Oznaka ID: ${oznakaItem}`;
	}

	const aktivnaKategorijaNaziv = params.id
		? prikaziNazivKategorije(params.id)
		: kategorijaFilter;

	useEffect(() => {
		if (stranica > ukupnoStranica) {
			setStranica(ukupnoStranica);
		}
	}, [stranica, ukupnoStranica]);

	function dohvatiIkonaKategorije(kategorijaVal) {
		const katId = dohvatiIdKategorije(kategorijaVal);
		if (katId === null) return "";
		const kat = kategorije.find((k) => String(k.id) === String(katId));
		return kat ? kat.ikona : "";
	}

	let items = [];
	for (let number = 1; number <= ukupnoStranica; number++) {
		items.push(
			<Pagination.Item
				key={number}
				active={number === stranica}
				aria-current={number === stranica ? "page" : undefined}
				onClick={() => setStranica(number)}>
				{number}
			</Pagination.Item>,
		);
	}

	function PromijeniUvjetPretrazivanja(e) {
		setUvjetiPretrazivanja(e.target.value);
		setStranica(1);
	}
	async function toggleOmiljeni(predmetId) {
		if (!isLoggedIn) {
			navigate(RouteNames.LOGIRANJE);
			return;
		}

		const id = String(predmetId ?? "");
		if (!id || id === "undefined") return;

		const jeOmiljen = omiljeniIds.includes(id);
		const odgovor = jeOmiljen
			? await PredmetiServices.ukloniOmiljeni(id)
			: await PredmetiServices.dodajOmiljeni(id);

		if (!odgovor?.success) {
			alert(odgovor?.message || "Omiljeni nisu dostupni.");
			return;
		}

		setOmiljeniIds((prev) =>
			jeOmiljen ? prev.filter((x) => x !== id) : [...prev, id],
		);
	}

	return (
		<>
			<motion.div
				initial={{ opacity: 0, x: -1000 }}
				animate={{ opacity: 1, x: 0 }}
				transition={{ duration: 0.4, ease: "easeOut", delay: 0.2 }}>
				<Heading as="h2" color="azure" className=" mb-2 mt-0">
					Svi Predmeti{" "}
					{aktivnaKategorijaNaziv
						? `- ${aktivnaKategorijaNaziv.toUpperCase()}`
						: ""}{" "}
					({ukupnoStavki})
				</Heading>
				<p style={{ color: "orange" }} className="m-3 text-center">
					trenutno ste na stranici {stranica} / {ukupnoStranica} stranica
				</p>

				<div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
					{isLoggedIn && (
						<Link to={RouteNames.PREDMET_NOVI} className="me-2">
							<Button variant="success">
								<FaPlus className="me-2" aria-hidden="true" />
								Dodaj predmet
							</Button>
						</Link>
					)}

					<div className="d-flex align-items-center gap-2 flex-wrap flex-lg-nowrap">
						<div className="d-flex align-items-center gap-1">
							<span
								className="fs-7"
								style={{ whiteSpace: "nowrap", color: "orange" }}>
								Sortiraj:
							</span>
							<Form.Select
								size="sm"
								aria-label="Sortiraj predmete"
								value={sortiranje}
								onChange={(e) => {
									setSortiranje(e.target.value);
									setStranica(1);
								}}
								style={{ width: "170px" }}>
								<option value="naziv-asc">Abecedi (A-Z)</option>
								<option value="naziv-desc">Abecedi (Z-A)</option>
								<option value="datum-postavljanja-desc">
									Datumu postavljanja (Novo)
								</option>
								<option value="datum-postavljanja-asc">
									Datumu postavljanja (Staro)
								</option>
								<option value="datum-zavrsetka-asc">
									Datumu završetka (Uskoro)
								</option>
								<option value="datum-zavrsetka-desc">
									Datumu završetka (Kasnije)
								</option>
							</Form.Select>
						</div>

						<div className="d-flex align-items-center gap-1">
							<span
								className="fs-7"
								style={{ whiteSpace: "nowrap", color: "orange" }}>
								Prikaz:
							</span>
							<Form.Select
								size="sm"
								aria-label="Broj predmeta po stranici"
								value={velicinaStranice}
								onChange={(e) => {
									setVelicinaStranice(parseInt(e.target.value));
									setStranica(1);
								}}
								style={{ width: "75px" }}>
								<option value="3">3</option>
								<option value="6">6</option>
								<option value="9">9</option>
								<option value="12">12</option>
								<option value="24">24</option>
							</Form.Select>
						</div>

						<InputGroup
							size="sm"
							className="flex-grow-1"
							style={{ minWidth: "180px", maxWidth: "420px" }}>
							<InputGroup.Text>
								<FaSearch />
							</InputGroup.Text>
							<Form.Control
								type="text"
								aria-label="Pretraži predmete"
								placeholder="Pretraži predmete"
								value={uvjetiPretrazivanja}
								onChange={PromijeniUvjetPretrazivanja}
							/>
						</InputGroup>
					</div>
				</div>
			</motion.div>

			<motion.div
				initial={{ opacity: 0, x: -1000 }}
				animate={{ opacity: 1, x: 0 }}
				transition={{ duration: 0.7, ease: "easeOut", delay: 0.3 }}>
				<Row xs={1} sm={2} lg={3} xl={4} className="g-3">
					{predmetiNaStranici && predmetiNaStranici.length > 0 ? (
						predmetiNaStranici.map((c) => {
							const pId = c.id || c.sifra;
							const jeOmiljen = omiljeniIds.includes(String(pId));
							const jeZavrseno = jeAukcijaZavrsena(c.zavrsava, sada);

							return (
								<Col key={pId}>
									<PredmetKartica
										predmet={c}
										kategorijaNaziv={prikaziNazivKategorije(c.kategorija)}
										kategorijaIkona={dohvatiIkonaKategorije(c.kategorija)}
										oznake={(Array.isArray(c.oznake) ? c.oznake : []).map(
											prikaziNazivOznake,
										)}
										jeOmiljen={jeOmiljen}
										onToggleOmiljeni={() => toggleOmiljeni(pId)}
										jeZavrseno={jeZavrseno}
										onBid={() => otvoriModalZaPonudu(c)}
										mozeUredivati={smijeMijenjatiPredmet(c, authUser)}
										onEdit={() =>
											navigate(`/predmeti/promijeni/${c.id || c.sifra}`)
										}
										onDelete={() => obrisi(c)}
									/>
								</Col>
							);
						})
					) : (
						<Col xs={12}>
							<p className="text-muted text-center py-4">
								Nema predmeta u odabranoj kategoriji.
							</p>
						</Col>
					)}
				</Row>

				{ukupnoStranica > 1 && (
					<div className="d-flex justify-content-center mt-4">
						<div className="d-flex d-sm-none align-items-center gap-2">
							<Button
								variant="secondary"
								size="sm"
								aria-label="Prva stranica"
								onClick={() => setStranica(1)}
								disabled={stranica === 1}>
								&laquo;&laquo;
							</Button>
							<Button
								variant="secondary"
								size="sm"
								aria-label="Prethodna stranica"
								onClick={() => setStranica((prev) => Math.max(prev - 1, 1))}
								disabled={stranica === 1}>
								&lsaquo;
							</Button>

							<span
								className="text-muted small px-2"
								style={{ whiteSpace: "nowrap" }}>
								<strong>{stranica}</strong> / {ukupnoStranica}
							</span>

							<Button
								variant="secondary"
								size="sm"
								aria-label="Sljedeća stranica"
								onClick={() =>
									setStranica((prev) => Math.min(prev + 1, ukupnoStranica))
								}
								disabled={stranica === ukupnoStranica}>
								&rsaquo;
							</Button>
							<Button
								variant="secondary"
								size="sm"
								aria-label="Posljednja stranica"
								onClick={() => setStranica(ukupnoStranica)}
								disabled={stranica === ukupnoStranica}>
								&raquo;&raquo;
							</Button>
						</div>

						<div className="d-none d-sm-block">
							<Pagination style={{ padding: "1rem" }}>
								<Pagination.First
									aria-label="Prva stranica"
									onClick={() => setStranica(1)}
									disabled={stranica === 1}
								/>
								<Pagination.Prev
									aria-label="Prethodna stranica"
									onClick={() => setStranica((prev) => Math.max(prev - 1, 1))}
									disabled={stranica === 1}
								/>

								{items}

								<Pagination.Next
									aria-label="Sljedeća stranica"
									onClick={() =>
										setStranica((prev) => Math.min(prev + 1, ukupnoStranica))
									}
									disabled={stranica === ukupnoStranica}
								/>
								<Pagination.Last
									aria-label="Posljednja stranica"
									onClick={() => setStranica(ukupnoStranica)}
									disabled={stranica === ukupnoStranica}
								/>
							</Pagination>
						</div>
					</div>
				)}
			</motion.div>

			{/* Modal za ponudu */}
			<Modal show={showModal} onHide={() => setShowModal(false)}>
				<Modal.Header closeButton>
					<Modal.Title>Unos ponude</Modal.Title>
				</Modal.Header>
				<Modal.Body>
					{odabraniPredmet &&
						(() => {
							const imaPonuda =
								Array.isArray(odabraniPredmet.ponude) &&
								odabraniPredmet.ponude.length > 0;
							const trenutnaCijena = imaPonuda
								? Number(
										odabraniPredmet.ponude[odabraniPredmet.ponude.length - 1]
											.cijena,
									)
								: Number(odabraniPredmet.pocetnaCijena);
							const minimalnaCijena = trenutnaCijena + 1;

							return (
								<Form>
									<Form.Group>
										<Form.Label>
											Vaša ponuda za: {odabraniPredmet.naziv}
										</Form.Label>
										<Form.Control
											type="number"
											aria-label="Iznos ponude"
											min={minimalnaCijena}
											value={iznosPonude}
											onChange={(e) => setIznosPonude(e.target.value)}
											isInvalid={Number(iznosPonude) < minimalnaCijena}
										/>
										<Form.Control.Feedback type="invalid">
											Ponuda mora biti minimalno {minimalnaCijena} €.
										</Form.Control.Feedback>
										<Form.Text className="text-muted">
											Trenutno važeća cijena je {trenutnaCijena} €. Minimalni
											iznos ponude je {minimalnaCijena} €.
										</Form.Text>
									</Form.Group>
								</Form>
							);
						})()}
				</Modal.Body>
				<Modal.Footer>
					<Button variant="secondary" onClick={() => setShowModal(false)}>
						Odustani
					</Button>
					<Button
						variant="primary"
						onClick={potvrdiPonudu}
						disabled={
							odabraniPredmet &&
							(() => {
								const imaPonuda =
									Array.isArray(odabraniPredmet.ponude) &&
									odabraniPredmet.ponude.length > 0;
								const trenutnaCijena = imaPonuda
									? Number(
											odabraniPredmet.ponude[odabraniPredmet.ponude.length - 1]
												.cijena,
										)
									: Number(odabraniPredmet.pocetnaCijena);
								return Number(iznosPonude) <= trenutnaCijena;
							})()
						}>
						Potvrdi ponudu
					</Button>
				</Modal.Footer>
			</Modal>
		</>
	);
}
