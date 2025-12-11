import logo from './logo.svg';
import './App.css';
import { Router,BrowserRouter as Router } from 'react-router-dom';
import LandingPage from './pages/landing.jsx';

function App() {
  return (
    <>
        <Router>

            <Routes>

               <Route path="/" element={<LandingPage></LandingPage>} />

            </Routes>

            </Router>
    </>
  );
}
export default App;