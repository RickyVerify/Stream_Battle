import "@/App.css";
import { Toaster } from "@/components/ui/sonner";
import ArenaPage from "@/pages/ArenaPage";

function App() {
  return (
    <div className="App dark">
      <ArenaPage />
      <Toaster theme="dark" position="top-center" />
    </div>
  );
}

export default App;
