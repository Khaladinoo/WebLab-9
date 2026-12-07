import { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";

export default function LoginPage() {
    const {user, token, login, register, sessionMessage, clearSessionMessage } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    
}