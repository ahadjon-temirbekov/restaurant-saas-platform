import React from "react";
import { Route, Routes, Navigate } from "react-router-dom";

// Login sahifangiz
import Login from "./pages/login/Login.jsx";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";

import RestaurantList from "./pages/restaurant/RestaurantList";
import RestaurantCreate from "./pages/restaurant/RestaurantCreate.jsx";
import RestaurantUpdate from "./pages/restaurant/RestaurantUpdate";
import RestaurantTable from "./pages/restaurant/RestaurantTable.jsx";

import TableCreate from "./pages/table/TableCreate.jsx";
import TableUpdate from "./pages/table/TableUpdate.jsx";
import TableProduct from "./pages/table/TableProduct.jsx";

import ProductCreate from "./pages/product/ProductCreate.jsx";
import ProductUpdate from "./pages/product/ProductUpdate.jsx";
import Tables from "./pages/table/Tables.jsx";
import Products from "./pages/product/Products.jsx";
import Check from "./pages/table/Check.jsx";
import Orders from "./pages/order/Orders.jsx";
import OrderItems from "./pages/order/OrderItems.jsx";
import TableHistory from "./pages/table/TableHistory.jsx";
import Categories from "./pages/category/Categories.jsx";
import CategoryCreate from "./pages/category/CategoryCreate.jsx";
import CategoryUpdate from "./pages/category/CategoryUpdate.jsx";
import DebtCreate from "./pages/debt/DebtCreate.jsx";
import Debts from "./pages/debt/Debts.jsx";
import Jobs from "./pages/job/Jobs.jsx";
import Employee from "./pages/employee/Employee.jsx";
import JobOffers from "./pages/job_offer/JobOffers.jsx";
import JobOfferAccept from "./pages/job_offer/JobOfferAccept.jsx";
import Profile from "./pages/profile/Profile.jsx";
import RejectOfferPage from "./pages/job_offer/RejectOfferPage.jsx";
import WorkSchedule from "./pages/work_schedule/WorkSchedule.jsx";
import FlashSale from "./pages/flash_sale/FlashSale.jsx";
import Ingredients from "./pages/ingredients/Ingredients.jsx";
import AIChat from "./pages/AI/AIChat.jsx";
import RecipeItem from "./pages/recipe_item/RecipeItem.jsx";
import ProductionBatches from "./pages/production_batches/ProductionBatches.jsx";
import Kitchen from "./pages/kitchen/Kitchen.jsx";

// Himoyalangan Marshrutlar Tekshiruvi
const ProtectedRoute = ({ children }) => {
    const token = localStorage.getItem("access_token");

    // Agar token bo'lmasa, login sahifasiga yo'naltiramiz
    if (!token) {
        return <Navigate to="/login" replace />;
    }

    return children;
};

const App = () => {
    return (
        <Routes>
            {/* Ochiq marshrut: Login sahifasi DashboardLayout siz ishlaydi */}
            <Route path="/login" element={<Login />} />

            {/* Himoyalangan marshrutlar: Faqat login qilganlar kirishi mumkin */}
            <Route
                element={
                    <ProtectedRoute>
                        <DashboardLayout />
                    </ProtectedRoute>
                }
            >
                <Route path="/" element={<Dashboard />} />

                <Route path="/products" element={<Products />} />

                <Route path="/categories" element={<Categories />} />
                <Route path="/restaurant/:restaurantId/category/create" element={<CategoryCreate />} />
                <Route path="/categories/:id/edit" element={<CategoryUpdate />} />

                <Route path="/debt/create/:restaurantId/:orderId" element={<DebtCreate />} />
                <Route path="/debts" element={<Debts />} />

                <Route path="/employees" element={<Employee />} />

                <Route path="/ingredients" element={<Ingredients />} />

                <Route path="/recipe-item" element={<RecipeItem />} />

                <Route path="/production-batches" element={<ProductionBatches />} />

                <Route path="/ai-chat" element={<AIChat />} />
                
                <Route path="/work-schedule" element={<WorkSchedule />} />

                <Route path="/kitchen" element={<Kitchen />} />

                <Route path="/flash-sale" element={<FlashSale />} />

                <Route path="/job-offers" element={<JobOffers />} />
                <Route path="/job-offers/:id/accept" element={<JobOfferAccept />} />
                <Route path="/job-offers/:id/reject" element={<RejectOfferPage />} />

                <Route path="/jobs" element={<Jobs />} />

                <Route path="/profile" element={<Profile />} />

                <Route path="/orders" element={<Orders />} />
                <Route path="/order/:orderId" element={<OrderItems />} />

                <Route path="/check/:id" element={<Check />} />

                <Route path="/restaurant/list" element={<RestaurantList />} />
                <Route path="/restaurant/create" element={<RestaurantCreate />} />
                <Route path="/restaurant/:id/update" element={<RestaurantUpdate />} />
                <Route path="/restaurant/:id/table" element={<RestaurantTable />} />

                <Route path="/restaurant/:id/table/create" element={<TableCreate />} />
                <Route path="/restaurant/table/:id/update" element={<TableUpdate />} />
                <Route path="/restaurant/:restaurantId/table/:tableId/product" element={<TableProduct />} />
                <Route path="/tables" element={<Tables />} />
                <Route path="/table/:tableId/history" element={<TableHistory />} />

                <Route path="/restaurant/:id/product/create/" element={<ProductCreate />} />
                <Route path="/restaurant/:restaurantId/product/:productId/update/" element={<ProductUpdate />} />
            </Route>

            {/* Noto'g'ri yoki yo'q URL kiritilsa, bosh sahifaga (yoki loginga) yo'naltirish */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
};

export default App;