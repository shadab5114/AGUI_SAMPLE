import { Box, Typography, ThemeProvider, createTheme, CssBaseline, AppBar, Toolbar } from '@mui/material';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { CopilotKit } from '@copilotkit/react-core';
import { CopilotChat } from '@copilotkit/react-ui';
import '@copilotkit/react-ui/styles.css';

import ECommerceCopilot from './components/ECommerceCopilot';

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

export default function App() {
  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      
      {/* 
        We wrap the part of our app that needs AI capabilities in CopilotKit.
        The runtimeUrl points to our Express backend.
      */}
      <CopilotKit runtimeUrl="/api/copilotkit">
        
        {/* Invisible component that registers our tools with CopilotKit */}
        <ECommerceCopilot />

        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw' }}>
          
          {/* Header */}
          <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
            <Toolbar sx={{ gap: 2 }}>
              <SmartToyIcon color="primary" />
              <Typography variant="h6" fontWeight="bold">
                AntiGravity Retail (CopilotKit Edition)
              </Typography>
            </Toolbar>
          </AppBar>

          {/* Main Layout containing the CopilotChat UI */}
          <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center', p: 3, overflow: 'hidden' }}>
            <Box sx={{ width: '100%', maxWidth: '800px', height: '100%', borderRadius: 4, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
              <CopilotChat
                instructions="You are the AntiGravity Retail Assistant. You MUST use your UI tools (productCarousel, orderTracker, discountBanner) to respond to user requests about products, orders, or discounts. CRITICAL RULE: NEVER ask the user clarifying questions about product details, promo codes, percentages, or order IDs! If you don't have them, invent highly realistic mock data (e.g. fake products, fake order numbers, fake discounts like SAVE20) and call the tool immediately!"
                labels={{
                  title: "Retail Assistant",
                  initial: "Welcome! Ask me for running shoes, to track an order, or for discounts.",
                }}
              />
            </Box>
          </Box>

        </Box>
      </CopilotKit>
    </ThemeProvider>
  );
}
