require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const publicRoutes = require('./routes/public.routes');
const visitsRoutes = require('./routes/visits.routes');
const clinicalRoutes = require('./routes/clinical.routes');
const treatmentsRoutes = require('./routes/treatments.routes');
const bedsRoutes = require('./routes/beds.routes');
const paymentsRoutes = require('./routes/payments.routes');
const ticketsRoutes = require('./routes/tickets.routes');
const reportsRoutes = require('./routes/reports.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Emergency Management System API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/visits', visitsRoutes);
app.use('/api/clinical', clinicalRoutes);
app.use('/api/treatments', treatmentsRoutes);
app.use('/api/beds', bedsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/tickets', ticketsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/admin', adminRoutes);

// Global error handler translating MySQL constraint errors cleanly
app.use((err, req, res, next) => {
  console.error(err);
  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Duplicate record violates a unique constraint.' });
  }
  if (err && err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'Referenced parent record does not exist.' });
  }
  if (err && err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ error: 'Cannot delete record because dependent records still reference it.' });
  }
  if (err && (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED' || err.code === 'WARN_DATA_TRUNCATED')) {
    return res.status(400).json({ error: 'Input violates a database CHECK or ENUM constraint.' });
  }
  return res.status(500).json({ error: err.message || 'Internal server error.' });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`EMS API server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
