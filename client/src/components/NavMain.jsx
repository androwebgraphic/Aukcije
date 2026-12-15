import { useEffect, useState } from 'react';
import Nav from 'react-bootstrap/Nav';
import Navbar from 'react-bootstrap/Navbar';
import { APP_NAME, RouteNames } from '../constants';
import { Link, useNavigate } from 'react-router-dom';
import { NavDropdown, Badge,Col,Row} from 'react-bootstrap';
import KategorijeServices from '../services/kategorije/KategorijeServices';
import ObavijestiService from '../services/obavijesti/ObavijestiService';
import useAuth from '../hooks/useAuth';
import aukcijelogo from '../img/Aukcije logo.png'
import { FaHeart } from 'react-icons/fa6';

function NavMain() {
  const navigate = useNavigate();
  const { isLoggedIn, isAdmin, authUser, logout } = useAuth();
  const CHAT_ENABLED = import.meta.env.PROD;
  const [expanded, setExpanded] = useState(false);
  const [kategorije, setKategorije] = useState([]);
  const [neProcitanihObavijesti, setNeProcitanihObavijesti] = useState(0);

  async function ucitajKategorije() {
    try {
      const response = await KategorijeServices.get();
      setKategorije(response.data || []);
    } catch (error) {
      console.error("Greška kod učitavanja kategorija:", error);
    }
  }

  useEffect(() => {
    ucitajKategorije();
  }, []);

  useEffect(() => {
    if (!isLoggedIn || !CHAT_ENABLED) {
      setNeProcitanihObavijesti(0);
      return;
    }

    let otkazano = false;

    async function ucitajBroj() {
      try {
        const odgovor = await ObavijestiService.broj();
        if (!otkazano && odgovor?.success) {
          setNeProcitanihObavijesti(odgovor.data?.broj ?? 0);
        }
      } catch (error) {
        console.error("Greška pri učitavanju broja obavijesti:", error);
      }
    }

    ucitajBroj();
    const interval = setInterval(ucitajBroj, 30000);

    return () => {
      otkazano = true;
      clearInterval(interval);
    };
  }, [isLoggedIn, CHAT_ENABLED]);

  // „Omiljeni” nije stvarna kategorija predmeta (nema svojih predmeta),
  // nego stranica s omiljenima — zato je ne prikazujemo u izborniku.
  // Filtrira se u renderu (ne samo pri učitavanju) da nestane i nakon HMR-a.
  const kategorijeZaPrikaz = kategorije.filter(
    (k) =>
      String(k?.naziv ?? "").trim().toLowerCase() !== "omiljeni" &&
      k?.ikona !== "omiljeni"
  );

  return (
    <>
      <Navbar expand="lg" data-bs-theme="dark" expanded={expanded} onToggle={(isOpen) => setExpanded(isOpen)}>
        <Navbar.Brand>
         <img className="logo" src={aukcijelogo} alt="Aukcije logo" />
          <Link style={{ textDecoration: "none" }} to="/">{APP_NAME}    </Link>
        </Navbar.Brand>
        <Navbar.Toggle
          aria-controls="basic-navbar-nav"
          aria-expanded={expanded}
          label={expanded ? 'Zatvori navigaciju' : 'Otvori navigaciju'}
          className="navbar-toggler-anim"
        >
          <span className="navbar-toggler-icon" aria-hidden="true">
            <span className="toggler-bar" />
            <span className="toggler-bar" />
            <span className="toggler-bar" />
          </span>
        </Navbar.Toggle>

        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto align-items-sm-center" aria-label="Glavna navigacija">
            <Nav.Link onClick={() => { navigate(RouteNames.HOME); setExpanded(false); }}>
              Početna
            </Nav.Link>

            {/* Programi (kategorije, oznake, korisnici, generiranje) - samo admin */}
            {isAdmin && (
              <NavDropdown title="Programi" id="programi-dropdown">
                <NavDropdown.Item as={Link} to={RouteNames.KATEGORIJE} onClick={() => setExpanded(false)}>
                  Kategorije
                </NavDropdown.Item>
                <NavDropdown.Item as={Link} to={RouteNames.OZNAKE} onClick={() => setExpanded(false)}>
                  Oznake
                </NavDropdown.Item>
                <NavDropdown.Item as={Link} to={RouteNames.KORISNICI} onClick={() => setExpanded(false)}>
                  Korisnici
                </NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item onClick={() => { navigate(RouteNames.GENERIRANJE_PODATAKA); setExpanded(false); }}>
                  Generiraj podatke
                </NavDropdown.Item >
                <Nav.Link style={{marginLeft:"5rem"}} onClick={() => { navigate(RouteNames.NADZORNA_PLOCA); setExpanded(false); }}>
                Nadzorna ploča
              </Nav.Link>
              </NavDropdown>
            )}

            {isLoggedIn && !isAdmin && (
              <Nav.Link
                onClick={() => {
                  navigate(RouteNames.KATEGORIJE);
                  setExpanded(false);
                }}>
                Kategorije
              </Nav.Link>
            )}

            {/* Predmeti - dostupno svima; dodavanje samo prijavljenima */}
            <NavDropdown title="Predmeti" id="predmeti-dropdown">
              <NavDropdown.Item as={Link} to={RouteNames.PREDMETI} onClick={() => setExpanded(false)}>
                Svi predmeti
              </NavDropdown.Item>

              {isLoggedIn && (
                <NavDropdown.Item as={Link} to={RouteNames.PREDMET_NOVI} onClick={() => setExpanded(false)}>
                  Novi predmet
                </NavDropdown.Item>
              )}

              {isLoggedIn && (
                <NavDropdown.Item as={Link} to={RouteNames.PREDMETI_OMILJENI} onClick={() => setExpanded(false)}>
                  <FaHeart className="me-2" aria-hidden="true" /> Omiljeni
                </NavDropdown.Item>
              )}

              {isLoggedIn && (
                <NavDropdown.Item as={Link} to={RouteNames.MOJE_AUKCIJE} onClick={() => setExpanded(false)}>
                  Moje aukcije
                </NavDropdown.Item>
              )}

              {kategorijeZaPrikaz.length > 0 && <NavDropdown.Divider />}

              {kategorijeZaPrikaz.map((k) => (
                <NavDropdown.Item
                  key={k.id}
                  as={Link}
                  to={`/predmeti/kategorija/${k.id}`}
                  onClick={() => setExpanded(false)}
                >
                  {k.naziv}
                </NavDropdown.Item>
              ))}
            </NavDropdown>

            {isLoggedIn && CHAT_ENABLED && (
              <>
                <Nav.Link
                  as={Link}
                  to={RouteNames.OBAVIJESTI}
                  onClick={() => setExpanded(false)}>
                  Obavijesti{" "}
                  {neProcitanihObavijesti > 0 && (
                    <Badge bg="danger" className="ms-1">
                      {neProcitanihObavijesti}
                    </Badge>
                  )}
                </Nav.Link>
                <Nav.Link
                  as={Link}
                  to={RouteNames.RAZGOVORI}
                  onClick={() => setExpanded(false)}>
                  Poruke
                </Nav.Link>
              </>
            )}

          <hr />

            {isLoggedIn ? (
              <>
          
            <NavDropdown title="Korisnik">
                    <NavDropdown.Item disabled aria-label="Prijavljeni korisnik" >
                      <Badge bg="success" >{authUser?.email}</Badge>
                      {isAdmin && <Badge bg="success" className="ms-2" >admin</Badge> ||  <Badge bg="warning" className="ms-2 ">korisnik</Badge>}
                    
                    </NavDropdown.Item>
              
            
                    <NavDropdown.Item onClick={() => { logout(); setExpanded(false); }} style={{marginLeft:"1rem"}}>
                      Odjava
                    </NavDropdown.Item>
           </NavDropdown>
          
              </>
            ) : (
              <>
                <Nav.Link onClick={() => { navigate(RouteNames.REGISTRACIJA); setExpanded(false); }}>
                  Registracija
                </Nav.Link>
                <Nav.Link onClick={() => { navigate(RouteNames.LOGIRANJE); setExpanded(false); }}>
                  Logiranje
                    </Nav.Link>
             
                </>
                
            )}
          </Nav>
          
        </Navbar.Collapse>



      </Navbar>
    </>
    
  );
}

export default NavMain;
