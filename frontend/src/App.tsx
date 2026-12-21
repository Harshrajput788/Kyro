import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import OnlinePresenceListener from "./components/socket/OnlinePresenseListener";

function App() {
    return (
        <BrowserRouter>
            <OnlinePresenceListener />
            <AppRoutes />
        </BrowserRouter>
    );
}

export default App;