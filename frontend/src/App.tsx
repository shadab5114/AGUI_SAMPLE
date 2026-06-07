import { useState, useRef, useEffect } from 'react';
import { 
  Box, TextField, IconButton, Typography, Paper, ThemeProvider, createTheme, CssBaseline, Avatar
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';
import { renderAgenticComponent } from './components/AgenticRegistry';

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#90caf9' },
    secondary: { main: '#f48fb1' },
    background: { default: '#121212', paper: '#1e1e1e' },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  },
});

type MessagePart = 
  | { type: 'text'; text: string }
  | { type: 'tool_call'; toolName: string; args: any; toolCallId: string };

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  parts: MessagePart[];
}

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      parts: [{ type: 'text', text: input }],
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    const historyForApi = [...messages, userMessage].map((m) => ({
      role: m.role,
      content: m.parts.filter(p => p.type === 'text').map(p => (p as any).text).join(' '),
    }));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyForApi }),
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      
      let currentModelMessageId = `model_${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: currentModelMessageId, role: 'model', parts: [] },
      ]);

      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        
        // SSE lines are separated by \n\n
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || ''; // keep the last incomplete chunk in buffer

        for (const part of parts) {
          if (part.startsWith('data: ')) {
            try {
              const dataStr = part.replace('data: ', '');
              const event = JSON.parse(dataStr);

              if (event.type === 'TEXT_MESSAGE_CONTENT') {
                setMessages((prev) => 
                  prev.map((m) => {
                    if (m.id === currentModelMessageId) {
                      const textParts = m.parts.filter(p => p.type === 'text') as { type: 'text', text: string }[];
                      const otherParts = m.parts.filter(p => p.type !== 'text');
                      
                      if (textParts.length === 0) {
                        return { ...m, parts: [...otherParts, { type: 'text', text: event.delta }] };
                      } else {
                        // Append to the last text part
                        const lastTextPart = textParts[textParts.length - 1];
                        lastTextPart.text += event.delta;
                        return { ...m, parts: [...otherParts, lastTextPart] };
                      }
                    }
                    return m;
                  })
                );
              } else if (event.type === 'TOOL_CALL') {
                setMessages((prev) => 
                  prev.map((m) => {
                    if (m.id === currentModelMessageId) {
                      return {
                        ...m,
                        parts: [
                          ...m.parts,
                          { type: 'tool_call', toolName: event.toolName, args: event.args, toolCallId: event.toolCallId }
                        ]
                      };
                    }
                    return m;
                  })
                );
              } else if (event.type === 'RUN_FINISHED') {
                setIsLoading(false);
              }
            } catch (err) {
              console.error("Failed to parse SSE JSON", part, err);
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error);
      setIsLoading(false);
    }
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', maxWidth: '800px', mx: 'auto', p: 2 }}>
        
        {/* Header */}
        <Box sx={{ py: 2, display: 'flex', alignItems: 'center', gap: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Avatar sx={{ bgcolor: 'primary.main' }}>
            <SmartToyIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" fontWeight="bold">AntiGravity Retail Assistant</Typography>
            <Typography variant="body2" color="text.secondary">Powered by AG-UI & A2UI</Typography>
          </Box>
        </Box>

        {/* Chat Area */}
        <Box sx={{ flexGrow: 1, overflowY: 'auto', py: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {messages.length === 0 && (
            <Box sx={{ textAlign: 'center', mt: 10, color: 'text.secondary' }}>
              <Typography variant="h6">Welcome to the Prototype!</Typography>
              <Typography variant="body2">Try asking for "running shoes", "track my order #12345", or "discounts".</Typography>
            </Box>
          )}

          {messages.map((msg) => (
            <Box 
              key={msg.id} 
              sx={{ 
                display: 'flex', 
                gap: 2,
                flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              }}
            >
              <Avatar sx={{ bgcolor: msg.role === 'user' ? 'secondary.main' : 'primary.main' }}>
                {msg.role === 'user' ? <PersonIcon /> : <SmartToyIcon />}
              </Avatar>
              
              <Box sx={{ maxWidth: '80%', display: 'flex', flexDirection: 'column', gap: 1 }}>
                {msg.parts.map((part, index) => {
                  if (part.type === 'text') {
                    // Only render text if it's not empty (sometimes Gemini returns empty text parts with function calls)
                    if (!part.text.trim()) return null;
                    return (
                      <Paper 
                        key={index} 
                        sx={{ 
                          p: 2, 
                          borderRadius: 3, 
                          bgcolor: msg.role === 'user' ? 'primary.dark' : 'background.paper',
                          color: msg.role === 'user' ? 'white' : 'text.primary',
                          borderTopRightRadius: msg.role === 'user' ? 4 : 24,
                          borderTopLeftRadius: msg.role === 'model' ? 4 : 24,
                        }}
                      >
                        <Typography sx={{ whiteSpace: 'pre-wrap' }}>{part.text}</Typography>
                      </Paper>
                    );
                  } else if (part.type === 'tool_call') {
                    // A2UI Component Render Boundary
                    return renderAgenticComponent(part.toolName, part.args, part.toolCallId);
                  }
                  return null;
                })}
              </Box>
            </Box>
          ))}
          <div ref={messagesEndRef} />
        </Box>

        {/* Input Area */}
        <Box sx={{ display: 'flex', gap: 1, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            disabled={isLoading}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 4 } }}
          />
          <IconButton 
            color="primary" 
            onClick={sendMessage} 
            disabled={isLoading || !input.trim()}
            sx={{ bgcolor: 'background.paper', borderRadius: 4, px: 3, '&:hover': { bgcolor: 'action.hover' } }}
          >
            <SendIcon />
          </IconButton>
        </Box>

      </Box>
    </ThemeProvider>
  );
}
