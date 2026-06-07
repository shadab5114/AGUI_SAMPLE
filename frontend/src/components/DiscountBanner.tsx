import { Paper, Typography, Box, Chip } from '@mui/material';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';

export interface DiscountBannerProps {
  promoCode: string;
  discountPercent: number;
  description: string;
}

export default function DiscountBanner({ promoCode, discountPercent, description }: DiscountBannerProps) {
  return (
    <Paper 
      elevation={4}
      sx={{ 
        my: 2, 
        p: 3, 
        borderRadius: 4, 
        background: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 99%, #fecfef 100%)',
        color: '#333',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
        maxWidth: '500px',
        width: '100%'
      }}
    >
      <LocalOfferIcon sx={{ fontSize: 40, color: '#e91e63', mb: 1 }} />
      <Typography variant="h4" fontWeight="900" sx={{ mb: 1, color: '#d81b60' }}>
        {discountPercent}% OFF
      </Typography>
      <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 500 }}>
        {description}
      </Typography>
      
      <Box 
        sx={{ 
          bgcolor: 'rgba(255, 255, 255, 0.8)', 
          px: 2, 
          py: 1, 
          borderRadius: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
        }}
      >
        <Typography variant="body2" fontWeight="bold">Use Code:</Typography>
        <Chip 
          label={promoCode} 
          color="secondary" 
          sx={{ fontWeight: 'bold', fontSize: '1rem', letterSpacing: 1 }} 
        />
      </Box>
    </Paper>
  );
}
