import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import Footer from "./Components/Footer/Footer";
import Navbar from "./Components/Navbar/Navbar";
import ScrollToTop from "./Components/ScrollToTop";
import Artist from "./Pages/Artist";
import ArtistDetail from "./Pages/ArtistDetail";
import ArtworkDetail from "./Pages/ArtworkDetail";
import Cart from "./Pages/Cart";
import Contact from "./Pages/Contact";
import Favorites from "./Pages/Favorites";
import Home from "./Pages/Home";
import Marketplace from "./Pages/Marketplace";
import NotFound from "./Pages/NotFound";

function App() {
  return (
    <Router>
      <ScrollToTop />
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Navbar />

      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/artwork/:id" element={<ArtworkDetail />} />
          <Route path="/artist" element={<Artist />} />
          <Route path="/artist/:id" element={<ArtistDetail />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />
    </Router>
  );
}

export default App;
