import { Route, Routes } from "react-router-dom";
import Layout from "@/components/Layout";
import DayPage from "@/pages/DayPage";
import HomePage from "@/pages/HomePage";
import NotFound from "@/pages/NotFound";
import QuizPage from "@/pages/QuizPage";
import StudyPage from "@/pages/StudyPage";
import WrongPage from "@/pages/WrongPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="day/:n" element={<DayPage />} />
        <Route path="day/:n/study" element={<StudyPage />} />
        <Route path="day/:n/quiz" element={<QuizPage />} />
        <Route path="wrong" element={<WrongPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
