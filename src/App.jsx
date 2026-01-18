import React from "react";
import Uploads from "./pages/Uploads";
import { Route, Routes } from "react-router-dom";

const App = () => {
  return (
    <div>
      <Routes>
        <Route path="/" element={<Uploads />} />
      </Routes>
    </div>
  );
};

export default App;
