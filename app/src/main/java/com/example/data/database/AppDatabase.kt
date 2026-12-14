package com.example.data.database

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.example.data.dao.OdaDao
import com.example.data.dao.RezervasyonDao
import com.example.data.dao.UserDao
import com.example.data.model.OdaModel
import com.example.data.model.RezervasyonModel
import com.example.data.model.User

@Database(entities = [User::class, OdaModel::class, RezervasyonModel::class], version = 9, exportSchema = false)
abstract class AppDatabase : RoomDatabase() {
    abstract fun userDao(): UserDao
    abstract fun odaDao(): OdaDao
    abstract fun rezervasyonDao(): RezervasyonDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getDatabase(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "rezervasyon_database"
                )
                .fallbackToDestructiveMigration()
                .build()
                INSTANCE = instance
                instance
            }
        }
    }
}
