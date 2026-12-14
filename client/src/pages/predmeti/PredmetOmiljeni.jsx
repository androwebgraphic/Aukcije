import { useEffect, useState } from "react";
import PredmetiServices from "../../services/predmeti/PredmetiServices";
import KategorijeServices from "../../services/kategorije/KategorijeServices";
import {
  Row,
  Col,
  Card,
  Button,
  Form,
  Carousel,
  InputGroup,
  Modal,
} from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { FaArrowTurnUp, FaHeart } from "react-icons/fa6";
import { FaSearch } from "react-icons/fa";
import Heading from "../../components/UI/Heading";
import { motion } from "framer-motion";
import Odbrojavanje from "../../components/Odbrojavanje";
import useLoading from "../../hooks/useLoading";
import useAuth from "../../hooks/useAuth";
import { RouteNames } from "../../constants";
import useModal from "../../hooks/useModal";
import { smijeMijenjatiPredmet } from "../../utils/ovlasti";
import PredmetKartica from "../../components/predmeti/PredmetKartica";

function ExpandableText({ text, maxLength = 100 }) {
  const [isExpanded, setIsExpanded] = useState(false);
  if (!text) return null;
  if (text.length <= maxLength) return <span>{text}</span>;
  const displayedText = isExpanded ? text : `${text.substring(0, maxLength)}`;
  return (
    <span>
      {displayedText}
      <span
        onClick={() => setIsExpanded(!isExpanded)}
        style={{ color: "green", cursor: "pointer", marginLeft: ".2rem", fontWeight: "bold" }}>
        {isExpanded ? <FaArrowTurnUp /> : "..."}
      </span>
    </span>
  );
}

function formatirajDatum(datumVrijednost) {
  if (!datumVrijednost) return "-";
  const datum = new Date(datumVrijednost);
  return isNaN(datum.getTime())
    ? "-"
    : datum.toLocaleString("hr-HR", { dateStyle: "short", timeStyle: "short" });
}

function deklinirajPonude(broj) {
  const n = Number(broj) || 0;
  const mod100 = n % 100;
  const mod10 = n % 10;
  if (mod10 === 1 && mod100 !== 11) return `${n} ponuda`;
  if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) {
    return `${n} ponude`;
  }
  return `${n} ponuda`;
}

function jeAukcijaZavrsena(datumZavrsetka) {
  if (!datumZavrsetka) return false;
  return new Date(datumZavrsetka).getTime() <= new Date().getTime();
}

function dohvatiIzvorSlike(slikaItem) {
  if (!slikaItem) return "";
  const slika =
    typeof slikaItem === "object"
      ? slikaItem.url || slikaItem.putanja || slikaItem.slika
      : slikaItem;
  if (typeof slika !== "string") return "";
  if (slika.startsWith("data:") || slika.startsWith("http") || slika.startsWith("/")) return slika;
  return `data:image/jpeg;base64,${slika}`;
}

export default function PredmetOmiljeni() {
  const { isLoggedIn, authUser, spremno } = useAuth();
  const navigate = useNavigate();

  const [omiljeniPredmeti, setOmiljeniPredmeti] = useState([]);
  const [kategorije, setKategorije] = useState([]);
  const [uvjetiPretrazivanja, setUvjetiPretrazivanja] = useState("");
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [odabraniPredmet, setOdabraniPredmet] = useState(null);
  const [iznosPonude, setIznosPonude] = useState(0);

  const { showLoading, hideLoading } = useLoading();
  const { showModal: otvoriPotvrdu } = useModal();

  useEffect(() => {
    if (!spremno) return;

    let otkazano = false;

    async function ucitajOmiljene() {
      setLoading(true);
      showLoading();

      try {
        const [katOdgovor, omiljeniOdgovor] = await Promise.all([
          KategorijeServices.get(),
          PredmetiServices.getOmiljene(),
        ]);

        if (otkazano) return;

        setKategorije(katOdgovor.data || katOdgovor || []);
        setOmiljeniPredmeti(omiljeniOdgovor.data || []);
      } catch (error) {
        console.error("Greška pri učitavanju omiljenih:", error);
        if (!otkazano) setOmiljeniPredmeti([]);
      } finally {
        hideLoading();
        if (!otkazano) setLoading(false);
      }
    }

    ucitajOmiljene();

    return () => {
      otkazano = true;
    };
  }, [spremno, authUser?.id]);

  async function obrisi(predmet) {
    const id = predmet.id || predmet.sifra;

    otvoriPotvrdu("Sigurno OBRISATI?", async () => {
      showLoading();
      try {
        await PredmetiServices.obrisi(id);
        setOmiljeniPredmeti((prev) =>
          prev.filter((p) => String(p.id || p.sifra) !== String(id)),
        );
      } catch (error) {
        console.error("Greška pri brisanju predmeta:", error);
        alert("Predmet nije moguće obrisati.");
      } finally {
        hideLoading();
      }
    });
  }

  async function ukloniIzOmiljenih(idZaUklanjanje) {
    const id = String(idZaUklanjanje);
    const odgovor = await PredmetiServices.ukloniOmiljeni(id);

    if (!odgovor?.success) {
      alert(odgovor?.message || "Predmet nije moguće ukloniti iz omiljenih.");
      return;
    }

    setOmiljeniPredmeti((prev) =>
      prev.filter((p) => String(p.id || p.sifra) !== id),
    );
  }

  function otvoriModalZaPonudu(predmet) {
    if (jeAukcijaZavrsena(predmet.zavrsava)) return;

    if (!isLoggedIn) {
      navigate(RouteNames.LOGIRANJE);
      return;
    }

    setOdabraniPredmet(predmet);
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
      Array.isArray(odabraniPredmet.ponude) && odabraniPredmet.ponude.length > 0;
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

      const osvjezen = await PredmetiServices.getByID(id);

      if (osvjezen?.success) {
        setOmiljeniPredmeti((prev) =>
          prev.map((p) =>
            String(p.id || p.sifra) === String(id) ? osvjezen.data : p,
          ),
        );
      }

      setShowModal(false);
      setOdabraniPredmet(null);
    } catch (error) {
      console.error("Greška:", error);
      alert("Slanje ponude nije uspjelo.");
    }
  }

  function dohvatiIkonaKategorije(kategorijaVal) {
    if (!kategorijaVal) return "";
    if (typeof kategorijaVal === "object") return kategorijaVal.ikona ?? "";
    const kategorija = kategorije.find(
      (k) => String(k.id) === String(kategorijaVal),
    );
    return kategorija?.ikona ?? "";
  }

  function prikaziNazivOznake(oznaka) {
    if (!oznaka) return "";
    if (typeof oznaka === "object") return oznaka.naziv || oznaka.name || "";
    return String(oznaka);
  }

  function prikaziNazivKategorije(kategorijaVal) {
    if (!kategorijaVal) return "Nepoznato";
    if (typeof kategorijaVal === "object" && kategorijaVal.naziv) {
      return kategorijaVal.naziv;
    }
    const kat = kategorije.find((s) => String(s.id) === String(kategorijaVal));
    return kat ? kat.naziv : "Nepoznato";
  }

  const filtriraniOmiljeni = omiljeniPredmeti.filter((c) =>
    uvjetiPretrazivanja
      ? c.naziv &&
        c.naziv.toLowerCase().includes(uvjetiPretrazivanja.toLowerCase())
      : true,
  );

  return (
    <>
      <motion.div
        initial={{ opacity: 0, x: -1000 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}>
        <Heading as="h2" color="azure" className="mb-2 mt-0">
          Omiljeni Predmeti ({filtriraniOmiljeni.length})
        </Heading>
        <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
          <Link to={RouteNames.PREDMETI} className="m-3">
            <Button variant="secondary" size="sm">
              Natrag na sve predmete
            </Button>
          </Link>
          <InputGroup className="mb-3" style={{ maxWidth: "300px" }}>
            <InputGroup.Text>
              <FaSearch aria-hidden="true" />
            </InputGroup.Text>
            <Form.Control
              type="text"
              aria-label="Pretraži omiljene predmete"
              placeholder="Pretraži omiljene..."
              value={uvjetiPretrazivanja}
              onChange={(e) => setUvjetiPretrazivanja(e.target.value)}
            />
          </InputGroup>
        </div>
      </motion.div>

      <Row xs={1} sm={2} lg={3} xl={4} className="g-3">
        {loading ? (
          <Col xs={12}>
            <p className="text-muted text-center py-4">Učitavanje...</p>
          </Col>
        ) : filtriraniOmiljeni.length > 0 ? (
          filtriraniOmiljeni.map((c) => {
            const pId = c.id || c.sifra;
            const jeZavrseno = jeAukcijaZavrsena(c.zavrsava);

            return (
              <Col key={pId}>
                <PredmetKartica
                  predmet={c}
                  kategorijaNaziv={prikaziNazivKategorije(c.kategorija)}
                  kategorijaIkona={dohvatiIkonaKategorije(c.kategorija)}
                  oznake={(Array.isArray(c.oznake) ? c.oznake : []).map(
                    prikaziNazivOznake,
                  )}
                  jeOmiljen
                  onToggleOmiljeni={() => ukloniIzOmiljenih(pId)}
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
              Nemate spremljenih omiljenih predmeta.
            </p>
          </Col>
        )}
      </Row>

      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Unos ponude</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {odabraniPredmet && (
            <Form>
              <Form.Group>
                <Form.Label>Ponuda za: {odabraniPredmet.naziv}</Form.Label>
                <Form.Control
                  type="number"
                  aria-label="Iznos ponude"
                  value={iznosPonude}
                  onChange={(e) => setIznosPonude(e.target.value)}
                />
              </Form.Group>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Odustani
          </Button>
          <Button variant="primary" onClick={potvrdiPonudu}>
            Potvrdi ponudu
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
