import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import NavBar from './components/NavBar';
import Login from './components/Login';
import Signup from './components/Signup';
import AdminDashboard from './components/AdminDashboard';
import UserList from './components/UserList';
import StoreList from './components/StoreList';
import UserDetails from './components/UserDetails';
import NormalUserDashboard from './components/NormalUserDashboard';
import StoreOwnerDashboard from './components/StoreOwnerDashboard';
import Profile from './components/Profile';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
    return (
        <AuthProvider>
            <Router>
                <NavBar />
                <div className="container mx-auto p-4">
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/signup" element={<Signup />} />
                        <Route path="/admin/dashboard" element={<ProtectedRoute component={AdminDashboard} role="admin" />} />
                        <Route path="/admin/users" element={<ProtectedRoute component={UserList} role="admin" />} />
                        <Route path="/admin/stores" element={<ProtectedRoute component={StoreList} role="admin" />} />
                        <Route path="/admin/users/:id" element={<ProtectedRoute component={UserDetails} role="admin" />} />
                        <Route path="/stores" element={<ProtectedRoute component={NormalUserDashboard} role="normal" />} />
                        <Route path="/dashboard" element={<ProtectedRoute component={StoreOwnerDashboard} role="store_owner" />} />
                        <Route path="/profile" element={<ProtectedRoute component={Profile} />} />
                        <Route path="/" element={<div>Home Page</div>} />
                    </Routes>
                </div>
            </Router>
        </AuthProvider>
    );
}

export default App;