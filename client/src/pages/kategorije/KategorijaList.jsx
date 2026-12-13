import { useEffect, useState } from "react"
import KategorijeServices from "../../services/kategorije/KategorijeServices"
import PredmetiServices from "../../services/predmeti/PredmetiServices"
import { Button, Row, Col, Card } from "react-bootstrap"
import { Link, useNavigate } from "react-router-dom"
import { RouteNames } from "../../constants"
import { FaArrowTurnUp } from "react-icons/fa6"
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa"
import Heading from "../../components/UI/Heading"
import { motion } from "framer-motion"
import IkonaKategorije from "../../components/UI/IkonaKategorije"
import useLoading from "../../hooks/useLoading"
import useModal from "../../hooks/useModal"
import useAuth from "../../hooks/useAuth"
import { dohvatiOmiljene } from "../../utils/omiljeni"
function ExpandableText({ text, maxLength = 100 }) {
  const [isExpanded, setIsExpanded] = useState(false);
  if (!text) return null; 
  if (text.length <= maxLength) {
    return <span>{text}</span>;
  }
  const displayedText = isExpanded ? text : `${text.substring(0, maxLength)}`;
  return (
    <span>
      {displayedText}
      <span 
        onClick={() => setIsExpanded(!isExpanded)} 
        style={{ color: 'green', cursor: 'pointer', marginLeft: '.2rem', fontWeight: 'bold' }}
      >
        {isExpanded ? <FaArrowTurnUp /> : '...'} 
      </span>
    </span>
  );
}
export default function KategorijaList() {
  const [kategorije, setKategorije] = useState([])
  const [predmeti, setPredmeti] = useState([])
  const navigate = useNavigate()
  const { showLoading, hideLoading, postaviNaslov } = useLoading()
    const { showModal } = useModal()
    const { authUser, isAdmin } = useAuth()
    const omiljeniIds = dohvatiOmiljene(authUser)
    // Brojimo samo omiljene koji postoje u aktivnom izvoru podataka —
    // memorija i Firebase imaju različite id-eve predmeta, pa stari id-evi
    // iz drugog izvora ne smiju utjecati na broj.
    const brojOmiljenih = (Array.isArray(predmeti) ? predmeti : []).filter((p) =>
      omiljeniIds.includes(String(p.id || p.sifra))
    ).length
  
  useEffect(() => { 
    showLoading()
    ucitajKategorije()
    ucitajPredmete()
    hideLoading()
    postaviNaslov('Lista kategorija')
  }, [])
  
  async function ucitajKategorije() {
    showLoading()
     
    try {
      const res = await KategorijeServices.get()
      // Ako API vraća objekt s podacima unutra (npr. .content), prilagodi ovdje
      const dohvaceneKategorije = Array.isArray(res.data) ? res.data : (res.data.content || res.data.kategorije || []);
      setKategorije(dohvaceneKategorije)
    } catch (err) {
      console.error("Greška pri učitavanju kategorija:", err)
    } finally {
      hideLoading()
    }
  }
  async function ucitajPredmete() {
    showLoading()
    try {
      const res = await PredmetiServices.get()
      const dohvaceniPredmeti = Array.isArray(res.data) ? res.data : (res.data.content || res.data.predmeti || []);
      setPredmeti(dohvaceniPredmeti)
    } catch (error) {
      console.error("Greška pri učitavanju predmeta:", error)
    } finally {
      hideLoading()
    }
  }
  async function obrisi(id) {
    showModal('Sigurno OBRISATI?', async () => {
      showLoading()
      try {
        await KategorijeServices.obrisi(id)
        await ucitajKategorije()
      } catch (err) {
        console.error("Greška pri brisanju kategorije:", err)
        alert("Kategoriju nije moguće obrisati. Provjerite postoji li još predmeta u njoj.")
      } finally {
        hideLoading()
      }
    })
  }
const deklinirajOglas = (broj) => {
  const kolicina = Number(broj) || 0; // Osigurava da je uvijek broj
  const mod100 = kolicina % 100;
  const mod10 = kolicina % 10;
  if (mod10 === 1 && mod100 !== 11) {
    return `${kolicina} oglas`;
  }
  return `${kolicina} oglasa`;
};

const jeOmiljenaKategorija = (kategorija) =>
  kategorija?.ikona === "omiljeni" ||
  String(kategorija?.naziv ?? "").trim().toLowerCase() === "omiljeni";

const deklinirajOmiljene = (broj) => {
  const kolicina = Number(broj) || 0;
  const mod100 = kolicina % 100;
  const mod10 = kolicina % 10;
  if (mod10 === 1 && mod100 !== 11) return `${kolicina} omiljeni predmet`;
  if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) {
    return `${kolicina} omiljena predmeta`;
  }
  return `${kolicina} omiljenih predmeta`;
};
  return (
    <>
        <motion.div 
          initial={{ opacity: 0, x: -100 }} 
          animate={{ opacity: 1, x: 0 }}     
          transition={{ duration: 0.4, ease: "easeOut", delay: 0.2 }}
        >
          <Heading as='h2'> Lista Kategorija <small>({kategorije.length})</small> </Heading>
          {isAdmin ? (
            <Link to={RouteNames.KATEGORIJA_NOVA}>
              <Button variant="success" className="mb-3">
                <FaPlus className="me-2" aria-hidden="true" />
                Dodaj kategoriju
              </Button>
            </Link>
          ) : (
            <p className="text-muted">
              Kategorije može mijenjati samo administrator.
            </p>
          )}
        </motion.div>
        {/* Ako nema kategorija, prikazujemo poruku da korisnik zna da je lista prazna */}
        {kategorije.length === 0 && (
          <p className="text-muted">Trenutno nema učitanih kategorija ili se podaci još učitavaju...</p>
        )}
        {/* Grid sa Bootstrap Card elementima */}
        <Row xs={1} sm={1} md={2} lg={3} className="g-2">
          {kategorije && kategorije.map((c, index) => {
            const brojPredmeta = Array.isArray(predmeti) ? predmeti.filter(p => {
              const katId = 
                (typeof p.kategorija === 'object' && p.kategorija !== null ? p.kategorija.id : p.kategorija) ?? 
                p.kategorijeId ?? 
                p.kategorijaId ?? 
                p.kategorija_id;
              return String(katId ?? "").trim() === String(c.id ?? "").trim();
            }).length : 0;
            const jeOmiljena = jeOmiljenaKategorija(c);
            const jedinstveniKey = c.id ? `${c.id}-${index}` : index;
            return (
              <Col key={jedinstveniKey} xs={12} sm={6} className="d-flex">
                <motion.div
                  initial={{ opacity: 0, x: -100 }} 
                  animate={{ opacity: 1, x: 0 }}     
                  transition={{ duration: 0.7, ease: "easeOut", delay: 0.4 }}
                  className="d-flex w-100"
                >
                  <Card className="h-100 w-100 shadow-sm border-0">
                    <Card.Body className="d-flex flex-column">
                      
                      {/* Zaglavlje kartice: Ikona i Naziv */}
                      <div className="d-flex align-items-center gap-3 mb-3">
                        <div 
                          className="p-1 rounded-circle d-flex align-items-center justify-content-center" 
                          style={{ backgroundColor: '#e7f1ff' }}
                        >
                          <IkonaKategorije nazivIkona={c.ikona} nazivKategorije={c.naziv} />
                        </div>
                        <div>
<Card.Title style={{ color: "#1a3580" }}>
  {c.naziv} ({jeOmiljena ? deklinirajOmiljene(brojOmiljenih) : deklinirajOglas(brojPredmeta)})
</Card.Title>                      </div>
                      </div>
                      {/* Opis kategorije */}
                      <Card.Text className="text-secondary flex-grow-1">
                        <strong>Opis:</strong>  <ExpandableText text={c.opis} maxLength={60} />
                      </Card.Text>
                    
                      {isAdmin && (
                        <div className="d-flex gap-2 pt-2 border-top">
                          <Button
                            variant="outline-warning"
                            className="flex-fill"
                            size="sm"
                            onClick={() => navigate(`/kategorije/${c.id}`)}
                            title="Promjena kategorije"
                            aria-label={`Promjena kategorije: ${c.naziv}`}
                          >
                            <FaEdit aria-hidden="true" />
                          </Button>
                          <Button
                            variant="outline-danger"
                            className="flex-fill"
                            size="sm"
                            onClick={() => obrisi(c.id)}
                            title="Brisanje kategorije"
                            aria-label={`Brisanje kategorije: ${c.naziv}`}
                          >
                            <FaTrash aria-hidden="true" />
                          </Button>
                        </div>
                      )}
         
                    </Card.Body>
                  </Card>
                </motion.div>
              </Col>
            );
          })}
        </Row>
    </>
  )
}