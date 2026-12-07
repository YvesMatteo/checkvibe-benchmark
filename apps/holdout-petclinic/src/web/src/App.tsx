import { Link, Route, Routes } from 'react-router-dom'
import VetDirectory from './pages/VetDirectory'
import Login from './pages/Login'
import PetProfile from './pages/PetProfile'
import RecordView from './pages/RecordView'
import FrontDesk from './pages/FrontDesk'

export default function App() {
  return (
    <>
      <nav className="nav">
        <Link to="/">PetClinic</Link>
        <Link to="/vets">Our vets</Link>
        <Link to="/login">Sign in</Link>
      </nav>
      <Routes>
        <Route path="/" element={<VetDirectory />} />
        <Route path="/vets" element={<VetDirectory />} />
        <Route path="/login" element={<Login />} />
        <Route path="/app/pets/:petId" element={<PetProfile />} />
        <Route path="/app/records/:recordId" element={<RecordView />} />
        {/* staff only, not linked from the nav */}
        <Route path="/staff/front-desk" element={<FrontDesk />} />
      </Routes>
    </>
  )
}
