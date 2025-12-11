import { useNavigate } from "react-router-dom";
import { useEffect } from "react";

const withAuth = (WrappedComponent) => {
  return function AuthComponent(props) {
    const navigate = useNavigate();

    const isAuthenticated = () => {
      return !!localStorage.getItem("token");
    };

    useEffect(() => {
      if (!isAuthenticated()) {
        navigate("/auth");
      }
    }, []);

    return <WrappedComponent {...props} />;
  };
  return AuthComponent;
};

export default withAuth;
