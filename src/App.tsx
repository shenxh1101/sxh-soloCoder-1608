import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import AssetList from './pages/assets/AssetList'
import AssetForm from './pages/assets/AssetForm'
import RequisitionList from './pages/requisitions/RequisitionList'
import ApproveList from './pages/requisitions/ApproveList'
import InventoryList from './pages/inventory/InventoryList'
import InventoryForm from './pages/inventory/InventoryForm'
import InventoryDetail from './pages/inventory/InventoryDetail'
import InventoryReport from './pages/inventory/InventoryReport'
import Statistics from './pages/Statistics'
import ExportCenter from './pages/ExportCenter'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/assets" element={<AssetList />} />
          <Route path="/assets/new" element={<AssetForm />} />
          <Route path="/assets/:id" element={<AssetForm />} />
          <Route path="/requisitions" element={<RequisitionList />} />
          <Route path="/requisitions/approve" element={<ApproveList />} />
          <Route path="/inventory" element={<InventoryList />} />
          <Route path="/inventory/new" element={<InventoryForm />} />
          <Route path="/inventory/:id" element={<InventoryDetail />} />
          <Route path="/inventory/:id/report" element={<InventoryReport />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/export" element={<ExportCenter />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
