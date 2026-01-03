import { useState } from "react";
import axios from "axios";
import { 
  Upload, Code, BookOpen, CheckCircle, Copy, FileText, 
  Loader2, FileJson, FileType, Lightbulb 
} from "lucide-react";
import { PDFDownloadLink, Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

// --- PDF Export Styles ---
const pdfStyles = StyleSheet.create({
  page: { padding: 40, fontFamily: 'Helvetica' },
  header: { fontSize: 22, marginBottom: 20, color: '#1d4ed8', fontWeight: 'bold' },
  sectionTitle: { fontSize: 16, marginTop: 15, marginBottom: 10, color: '#334155', borderBottom: 1, borderColor: '#e2e8f0' },
  qBox: { marginBottom: 15, padding: 10, backgroundColor: '#f8fafc', borderRadius: 4 },
  question: { fontSize: 11, fontWeight: 'bold', marginBottom: 5 },
  answer: { fontSize: 10, color: '#15803d', marginTop: 4 },
  explanation: { fontSize: 9, color: '#64748b', marginTop: 4, fontStyle: 'italic' },
  codeBlock: { padding: 10, backgroundColor: '#0f172a', borderRadius: 4, marginTop: 5 },
  codeText: { color: '#10b981', fontSize: 9, fontSans: 'Courier' }
});

// --- PDF Document Component ---
const StudyGuidePDF = ({ questions, practicalWork }) => (
  <Document>
    <Page size="A4" style={pdfStyles.page}>
      <Text style={pdfStyles.header}>AI Study Companion Report</Text>
      
      <Text style={pdfStyles.sectionTitle}>Quiz Questions</Text>
      {questions.map((q, i) => (
        <View key={i} style={pdfStyles.qBox}>
          <Text style={pdfStyles.question}>{i + 1}. {q.question}</Text>
          <Text style={pdfStyles.answer}>Correct Answer: {q.answer}</Text>
          {q.explanation && <Text style={pdfStyles.explanation}>Reason: {q.explanation}</Text>}
        </View>
      ))}

      {practicalWork && (
        <View style={{ marginTop: 20 }}>
          <Text style={pdfStyles.sectionTitle}>Practical Lab: {practicalWork.title}</Text>
          <Text style={{ fontSize: 10, marginBottom: 5 }}>{practicalWork.description}</Text>
          <View style={pdfStyles.codeBlock}>
            <Text style={pdfStyles.codeText}>{practicalWork.starterCode}</Text>
          </View>
        </View>
      )}
    </Page>
  </Document>
);

export default function App() {
  const [file, setFile] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [practicalWork, setPracticalWork] = useState(null);
  const [loading, setLoading] = useState(false);

  // --- Main Upload Logic ---
  const handleUpload = async () => {
    if (!file) return alert("Please select a PDF file first");
    
    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);
    setQuestions([]);
    setPracticalWork(null);

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/generate`, formData);
      
      // Map questions to include local UI states for explanations
      const formattedQuestions = res.data.questions.map(q => ({
        ...q,
        explanation: null,
        expLoading: false
      }));

      setQuestions(formattedQuestions);
      setPracticalWork(res.data.practicalWork);
    } catch (err) {
      alert("Failed to generate content.");
    } finally {
      setLoading(false);
    }
  };

  // --- AI Explanation Logic ---
  const getExplanation = async (index) => {
    const q = questions[index];
    
    // Set loading for this specific question
    setQuestions(prev => prev.map((item, i) => 
      i === index ? { ...item, expLoading: true } : item
    ));

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/explain-answer`, {
        question: q.question,
        options: q.options,
        answer: q.answer
      });

      setQuestions(prev => prev.map((item, i) => 
        i === index ? { ...item, explanation: res.data.explanation, expLoading: false } : item
      ));
    } catch (err) {
      setQuestions(prev => prev.map((item, i) => 
        i === index ? { ...item, expLoading: false } : item
      ));
    }
  };

  // --- JSON Export ---
  const exportJSON = () => {
    const dataStr = JSON.stringify({ questions, practicalWork }, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "study_guide.json";
    link.click();
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-10 font-sans text-slate-900">
      <div className="max-w-5xl mx-auto">
        
        {/* Header */}
        <header className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-blue-700 flex items-center justify-center gap-3">
            <BookOpen size={36} /> AI Study Companion
          </h1>
          <p className="text-slate-500 mt-2 text-lg">Turn PDF notes into interactive quizzes and code labs.</p>
        </header>

        {/* Upload Section */}
        <section className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 mb-10">
          <div className="flex flex-col items-center border-2 border-dashed border-slate-300 p-8 rounded-xl bg-slate-50">
            <FileText className="text-blue-500 mb-4" size={48} />
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setFile(e.target.files[0])}
              className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
          </div>
          <button
            onClick={handleUpload}
            disabled={loading}
            className="w-full mt-6 py-4 rounded-xl text-white font-bold text-lg flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-all"
          >
            {loading ? <><Loader2 className="animate-spin" /> Generating Material...</> : <><Upload size={20} /> Generate Study Guide</>}
          </button>
        </section>

        {/* Export Toolbar */}
        {questions.length > 0 && (
          <div className="flex flex-wrap gap-4 mb-8 justify-center animate-in fade-in slide-in-from-bottom-4">
            <button onClick={exportJSON} className="flex items-center gap-2 px-6 py-2 bg-slate-800 text-white rounded-lg hover:bg-black transition-all">
              <FileJson size={18} /> Export JSON
            </button>
            <PDFDownloadLink 
              document={<StudyGuidePDF questions={questions} practicalWork={practicalWork} />} 
              fileName="StudyGuide.pdf"
              className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all"
            >
              {({ loading }) => loading ? "Preparing PDF..." : <><FileType size={18} /> Download PDF Report</>}
            </PDFDownloadLink>
          </div>
        )}

        {/* Dynamic Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Quiz Section */}
          <div className={`${practicalWork ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-6`}>
            {questions.length > 0 && (
              <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800">
                <CheckCircle className="text-green-500" /> Knowledge Check
              </h2>
            )}
            {questions.map((q, index) => (
              <div key={index} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm transition-all hover:border-blue-200">
                <p className="font-bold text-lg text-slate-800 mb-4">
                  <span className="text-blue-600 mr-2">{index + 1}.</span> {q.question}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {q.options.map((opt, i) => (
                    <div key={i} className="p-3 border rounded-lg bg-slate-50 text-slate-700 text-sm">
                      {opt}
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-100">
                  <p className="text-green-700 font-bold text-sm">Correct Answer: {q.answer}</p>
                </div>

                {/* AI Explanation Area */}
                {q.explanation ? (
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-100 animate-in zoom-in-95 duration-300">
                    <p className="text-blue-800 text-xs font-semibold mb-1 flex items-center gap-1">
                      <Lightbulb size={14} /> AI Reasoning:
                    </p>
                    <p className="text-slate-700 text-sm italic">{q.explanation}</p>
                  </div>
                ) : (
                  <button 
                    onClick={() => getExplanation(index)}
                    disabled={q.expLoading}
                    className="mt-4 text-blue-600 text-xs font-medium flex items-center gap-1 hover:underline disabled:opacity-50"
                  >
                    {q.expLoading ? <Loader2 className="animate-spin" size={12}/> : <Lightbulb size={12} />}
                    Explain why this is correct
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Practical/Coding Section */}
          {practicalWork && (
            <aside className="lg:col-span-5 space-y-6">
              <h2 className="text-2xl font-bold flex items-center gap-2 text-slate-800">
                <Code className="text-purple-500" /> Practical Lab
              </h2>
              <div className="bg-slate-900 text-slate-100 p-6 rounded-xl shadow-xl border border-slate-800 sticky top-10">
                <div className="flex justify-between items-start mb-4">
                  <span className="bg-purple-600 text-[10px] uppercase font-black px-2 py-1 rounded tracking-widest">
                    {practicalWork.language || 'Logic'}
                  </span>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(practicalWork.starterCode);
                      alert("Code copied!");
                    }} 
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    <Copy size={18} />
                  </button>
                </div>
                <h3 className="text-xl font-bold text-purple-400 mb-2">{practicalWork.title}</h3>
                <p className="text-slate-300 text-sm mb-6 leading-relaxed">
                  {practicalWork.description}
                </p>
                <div className="relative">
                  <pre className="bg-black/50 p-4 rounded-lg overflow-x-auto text-xs font-mono border border-slate-700 text-green-400">
                    <code>{practicalWork.starterCode}</code>
                  </pre>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}