import React, { useContext } from 'react';
import { Route, Navigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';

const ProtectedRoute = ({ component: Component, role, ...rest }) => {
    const { user } = useContext(AuthContext);
    return (
        <Route
            {...rest}
            element={
                !user ? (
                    <Navigate to="/login" />
                ) : role && user.role !== role ? (
                    <Navigate to="/login" />
                ) : (
                    <Component />
                )
            }
        />
    );
};

export default ProtectedRoute;