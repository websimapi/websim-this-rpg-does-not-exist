import React from 'react';
import ReactDOM from 'react-dom';

// Main App Component
const App = () => {
  const [room] = React.useState(() => new WebsimSocket());
  const [activeTab, setActiveTab] = React.useState('gallery');
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const [creatorInfo, setCreatorInfo] = React.useState(null);

  // Get creator info on mount
  React.useEffect(() => {
    const getCreatorInfo = async () => {
      const creator = await window.websim.getCreatedBy();
      setCreatorInfo(creator);
    };
    getCreatorInfo();
  }, []);

  // Show toast message
  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="max-w-7xl mx-auto mt-8">
        {activeTab === 'create' && (
          <CreateForm 
            room={room} 
            setIsGenerating={setIsGenerating} 
            showToast={showToast} 
          />
        )}
        
        {activeTab === 'gallery' && (
          <Gallery room={room} />
        )}
      </main>
      
      {isGenerating && <GeneratingOverlay />}
      {toast && <Toast message={toast} />}
      
      <footer className="text-center text-gray-400 mt-12 pb-4">
        <p>Created by {creatorInfo?.username || 'loading...'}</p>
      </footer>
    </div>
  );
};

// Header Component
const Header = ({ activeTab, setActiveTab }) => {
  return (
    <header className="max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="title-font text-4xl md:text-5xl text-indigo-400">
          This RPG Does Not Exist
        </h1>
        
        <div className="flex gap-2">
          <button 
            onClick={() => setActiveTab('gallery')}
            className={`px-4 py-2 rounded-lg font-medium ${
              activeTab === 'gallery' 
                ? 'bg-indigo-600 text-white' 
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Gallery
          </button>
          <button 
            onClick={() => setActiveTab('create')}
            className={`px-4 py-2 rounded-lg font-medium ${
              activeTab === 'create' 
                ? 'bg-indigo-600 text-white' 
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Create
          </button>
        </div>
      </div>
      
      <p className="mt-4 text-lg text-gray-300">
        Generate unique RPG game concepts with AI-powered text and visuals.
      </p>
    </header>
  );
};

// Create Form Component
const CreateForm = ({ room, setIsGenerating, showToast }) => {
  const [formData, setFormData] = React.useState({
    title: '',
    genre: '',
    setting: '',
    theme: '',
    uniqueFeature: '',
  });
  
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title || !formData.genre || !formData.setting) {
      showToast('Please fill in at least the title, genre, and setting fields');
      return;
    }
    
    setIsGenerating(true);
    
    try {
      // First LLM call - Generate RPG description
      const prompt = `Create a detailed description for an RPG game with the following details:
Title: ${formData.title}
Genre: ${formData.genre}
Setting: ${formData.setting}
Theme: ${formData.theme || 'not specified'}
Unique Feature: ${formData.uniqueFeature || 'not specified'}

Your response should be creative and include:
1. A captivating introduction to the world
2. The main conflict or quest
3. At least one unique gameplay mechanic
4. Description of 2-3 character classes or types
5. Brief mention of key locations

Format this as a professional game description that would appear on a game store page.`;

      const textCompletion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "You are an expert RPG game designer and creative writer. Create engaging, original game concepts with vivid descriptions."
          },
          {
            role: "user",
            content: prompt
          }
        ]
      });
      
      const gameDescription = textCompletion.content;
      
      // Second LLM call - Generate image prompt based on description
      const imagePromptResult = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: "You are an expert in crafting detailed image generation prompts. Create prompts that will result in beautiful, detailed fantasy art."
          },
          {
            role: "user",
            content: `Based on this RPG game description, create a detailed image generation prompt for the game's key art or cover image. The prompt should be descriptive, focusing on style, mood, characters, setting, and colors.

Description:
${gameDescription}

Format your answer as a detailed image prompt only with no explanations, focusing on creating a visually striking fantasy art piece. Include art style references like "digital art", "oil painting", "concept art", etc.`
          }
        ]
      });
      
      const imagePrompt = imagePromptResult.content;
      
      // Generate image using the prompt
      const imageResult = await websim.imageGen({
        prompt: imagePrompt,
        aspect_ratio: "16:9"
      });
      
      // Store in database
      await room.collection('rpg_games').create({
        title: formData.title,
        description: gameDescription,
        imageUrl: imageResult.url,
        imagePrompt: imagePrompt,
        genre: formData.genre,
        setting: formData.setting,
        theme: formData.theme || '',
        uniqueFeature: formData.uniqueFeature || '',
        timestamp: new Date().toISOString()
      });
      
      // Reset form
      setFormData({
        title: '',
        genre: '',
        setting: '',
        theme: '',
        uniqueFeature: '',
      });
      
      showToast('RPG concept generated successfully!');
    } catch (error) {
      console.error('Error generating RPG:', error);
      showToast('Error generating RPG. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };
  
  return (
    <div className="max-w-2xl mx-auto bg-gray-800 p-6 rounded-lg">
      <h2 className="text-2xl font-bold mb-6">Create Your RPG Concept</h2>
      
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block mb-2">Game Title*</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            className="form-input"
            placeholder="The Chronicles of..."
            required
          />
        </div>
        
        <div className="mb-4">
          <label className="block mb-2">Genre*</label>
          <input
            type="text"
            name="genre"
            value={formData.genre}
            onChange={handleChange}
            className="form-input"
            placeholder="Fantasy, Sci-Fi, Horror, etc."
            required
          />
        </div>
        
        <div className="mb-4">
          <label className="block mb-2">Setting*</label>
          <input
            type="text"
            name="setting"
            value={formData.setting}
            onChange={handleChange}
            className="form-input"
            placeholder="Mystic forest, Cyberpunk city, etc."
            required
          />
        </div>
        
        <div className="mb-4">
          <label className="block mb-2">Theme (Optional)</label>
          <input
            type="text"
            name="theme"
            value={formData.theme}
            onChange={handleChange}
            className="form-input"
            placeholder="Redemption, Corruption, Survival, etc."
          />
        </div>
        
        <div className="mb-6">
          <label className="block mb-2">Unique Feature (Optional)</label>
          <input
            type="text"
            name="uniqueFeature"
            value={formData.uniqueFeature}
            onChange={handleChange}
            className="form-input"
            placeholder="Time manipulation, Shapeshifting, etc."
          />
        </div>
        
        <button
          type="submit"
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition-colors"
        >
          Generate RPG
        </button>
      </form>
    </div>
  );
};

// Gallery Component
const Gallery = ({ room }) => {
  const rpgGames = React.useSyncExternalStore(
    room.collection('rpg_games').subscribe,
    () => room.collection('rpg_games').getList().reverse()
  );
  
  const [selectedRpg, setSelectedRpg] = React.useState(null);
  
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">RPG Gallery</h2>
      
      {rpgGames.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-xl text-gray-400">No RPGs generated yet. Be the first to create one!</p>
        </div>
      ) : (
        <div className="grid responsive-grid gap-6">
          {rpgGames.map(game => (
            <div 
              key={game.id} 
              className="rpg-card overflow-hidden cursor-pointer"
              onClick={() => setSelectedRpg(game)}
            >
              <img 
                src={game.imageUrl} 
                alt={game.title} 
                className="w-full h-52 object-cover"
              />
              <div className="p-4">
                <h3 className="text-xl font-bold title-font text-indigo-300">{game.title}</h3>
                <p className="text-gray-400 mt-1">{game.genre} • {game.setting}</p>
                <p className="mt-2 line-clamp-3">{game.description.substring(0, 120)}...</p>
                <p className="mt-2 text-sm text-gray-500">
                  Created by {game.username} • {new Date(game.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {selectedRpg && (
        <RpgModal rpg={selectedRpg} onClose={() => setSelectedRpg(null)} />
      )}
    </div>
  );
};

// RPG Detail Modal
const RpgModal = ({ rpg, onClose }) => {
  // Handle click outside to close
  const modalRef = React.useRef();
  
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (modalRef.current && !modalRef.current.contains(event.target)) {
        onClose();
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);
  
  // Prevent scrolling when modal is open
  React.useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div ref={modalRef} className="bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="relative">
          <img 
            src={rpg.imageUrl} 
            alt={rpg.title} 
            className="w-full h-64 md:h-80 object-cover rounded-t-lg"
          />
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 bg-black bg-opacity-50 text-white rounded-full w-10 h-10 flex items-center justify-center hover:bg-opacity-70"
          >
            ✕
          </button>
        </div>
        
        <div className="p-6">
          <h2 className="text-3xl font-bold title-font text-indigo-300 mb-2">{rpg.title}</h2>
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="bg-indigo-900 text-indigo-200 px-3 py-1 rounded-full text-sm">{rpg.genre}</span>
            <span className="bg-indigo-900 text-indigo-200 px-3 py-1 rounded-full text-sm">{rpg.setting}</span>
            {rpg.theme && (
              <span className="bg-indigo-900 text-indigo-200 px-3 py-1 rounded-full text-sm">{rpg.theme}</span>
            )}
          </div>
          
          <div className="mt-4 whitespace-pre-line">
            {rpg.description.split('\n\n').map((paragraph, index) => (
              <p key={index} className="mb-4">{paragraph}</p>
            ))}
          </div>
          
          {rpg.uniqueFeature && (
            <div className="mt-6">
              <h3 className="text-xl font-semibold mb-2">Unique Feature</h3>
              <p>{rpg.uniqueFeature}</p>
            </div>
          )}
          
          <div className="mt-6 text-sm text-gray-400">
            <p>Created by {rpg.username} on {new Date(rpg.created_at).toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Loading Overlay Component
const GeneratingOverlay = () => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex flex-col items-center justify-center z-50">
      <div className="loading-spinner mb-4"></div>
      <p className="text-xl">Generating your RPG...</p>
      <p className="text-gray-400 mt-2">This may take up to 30 seconds</p>
    </div>
  );
};

// Toast Notification Component
const Toast = ({ message }) => {
  return (
    <div className="toast">
      {message}
    </div>
  );
};

// Render the App
ReactDOM.render(<App />, document.getElementById('root'));

