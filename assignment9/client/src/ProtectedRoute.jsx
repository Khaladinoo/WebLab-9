import {Navigate, useLocation} from 'react-router-dom';
import {useAuth} from './AuthContext.jsx';

export default function ProtectedRoute({ children }) {
    const { token, user } = useAuth();
    const location = userLocation();

    if (!token || !user) {
        return <Navigate to="/login" state={{from: location}} replace/>;
    }
    return children;
}