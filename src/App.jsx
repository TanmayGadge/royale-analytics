import { useState } from "react";
import DeckBuilder from "./components/DeckBuilder";
import "./App.css";

function App() {
  const [count, setCount] = useState(0);

  return (
    <>
      <DeckBuilder />
    </>
  );
}

export default App;
