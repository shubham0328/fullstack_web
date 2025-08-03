import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../AuthContext';

const NavBar = () => {
    const { user, logout } = useContext(AuthContext);

    if (!user) {
        return (
            <nav className="bg-gray-800 p-4">
                <div className="container mx-auto flex justify-between">
                    <Link to="/" className="text-white font-bold">Roxiler</Link>
                    <div>
                        <Link to="/login" className="text-white mr-4">Login</Link>
                        <Link to="/signup" className="text-white">Signup</Link>
                    </div>
                </div>
            </nav>
        );
    }

    return (
        <nav className="bg-gray-800 p-4">
            <div className="container mx-auto flex justify-between">
                <Link to="/" className="text-white font-bold">Roxiler</Link>
                <div>
                    {user.role === 'admin' && (
                        <>
                            <Link to="/admin/dashboard" className="text-white mr-4">Dashboard</Link>
                            <Link to="/admin/users" className="text-white mr-4">Users</Link>
                            <Link to="/admin/stores" className="text-white mr-4">Stores</Link>
                        </>
                    )}
                    {user.role === 'normal' && (
                        <Link to="/stores" className="text-white mr-4">Stores</Link>
                    )}
                    {user.role === 'store_owner' && (
                        <Link to="/dashboard" className="text-white mr-4">Dashboard</Link>
                    )}
                    <Link to="/profile" className="text-white mr-4">Profile</Link>
                    <button onClick={logout} className="text-white">Logout</button>
                </div>
            </div>
        </nav>
    );
};

export default NavBar;