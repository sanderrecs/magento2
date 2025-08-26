import React from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import KnightmareGame from "./components/KnightmareGame";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<KnightmareGame />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;