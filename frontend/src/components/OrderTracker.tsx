import { Box, Stepper, Step, StepLabel, Typography, Paper } from '@mui/material';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

export interface OrderTrackerProps {
  orderId: string;
  status: 'Confirmed' | 'Packed' | 'Shipped' | 'Delivered';
  estimatedDelivery: string;
}

const steps = ['Confirmed', 'Packed', 'Shipped', 'Delivered'];

export default function OrderTracker({ orderId, status, estimatedDelivery }: OrderTrackerProps) {
  const activeStep = steps.indexOf(status);

  return (
    <Paper elevation={3} sx={{ p: 3, my: 2, borderRadius: 3, width: '100%', maxWidth: '500px', bgcolor: 'background.paper' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" fontWeight="bold">
          Order {orderId}
        </Typography>
        {status === 'Delivered' ? (
          <CheckCircleIcon color="success" />
        ) : (
          <LocalShippingIcon color="primary" />
        )}
      </Box>

      <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 4 }}>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      <Box sx={{ bgcolor: 'action.hover', p: 2, borderRadius: 2, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          Estimated Delivery
        </Typography>
        <Typography variant="h6" color="primary.main" fontWeight="bold">
          {estimatedDelivery}
        </Typography>
      </Box>
    </Paper>
  );
}
