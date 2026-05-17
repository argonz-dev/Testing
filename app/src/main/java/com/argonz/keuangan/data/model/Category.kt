package com.argonz.keuangan.data.model

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.ui.graphics.vector.ImageVector

data class Category(
    val name: String,
    val icon: ImageVector,
    val type: TransactionType
)

object Categories {
    val incomeCategories = listOf(
        Category("Gaji", Icons.Default.AccountBalance, TransactionType.INCOME),
        Category("Freelance", Icons.Default.Computer, TransactionType.INCOME),
        Category("Investasi", Icons.Default.TrendingUp, TransactionType.INCOME),
        Category("Hadiah", Icons.Default.CardGiftcard, TransactionType.INCOME),
        Category("Lainnya", Icons.Default.MoreHoriz, TransactionType.INCOME)
    )

    val expenseCategories = listOf(
        Category("Makanan", Icons.Default.Restaurant, TransactionType.EXPENSE),
        Category("Transport", Icons.Default.DirectionsCar, TransactionType.EXPENSE),
        Category("Belanja", Icons.Default.ShoppingCart, TransactionType.EXPENSE),
        Category("Hiburan", Icons.Default.SportsEsports, TransactionType.EXPENSE),
        Category("Kesehatan", Icons.Default.LocalHospital, TransactionType.EXPENSE),
        Category("Pendidikan", Icons.Default.School, TransactionType.EXPENSE),
        Category("Tagihan", Icons.Default.Receipt, TransactionType.EXPENSE),
        Category("Lainnya", Icons.Default.MoreHoriz, TransactionType.EXPENSE)
    )

    fun getAllCategories(type: TransactionType): List<Category> {
        return when (type) {
            TransactionType.INCOME -> incomeCategories
            TransactionType.EXPENSE -> expenseCategories
        }
    }
}
