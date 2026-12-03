
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import DoctorDashboardPage from "./pages/DoctorDashboardPage";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
    return (
        <BrowserRouter>
            <Routes>

                <Route
                    path="/"
                    element={<Navigate to="/login" replace />}
                />

                <Route
                    path="/login"
                    element={<LoginPage />}
                />

                <Route
                    path="/register"
                    element={<RegisterPage />}
                />

                {/* Panel del paciente */}
                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={["PATIENT"]}>
                            <DashboardPage />
                        </ProtectedRoute>
                    }
                />

                {/* Panel del médico */}
                <Route
                    path="/doctor/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={["DOCTOR"]}>
                            <DoctorDashboardPage />
                        </ProtectedRoute>
                    }
                />

            </Routes>
        </BrowserRouter>
    );
}

export default App;
