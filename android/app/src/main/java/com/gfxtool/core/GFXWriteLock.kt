package com.gfxtool.core

import java.util.concurrent.atomic.AtomicBoolean

object GFXWriteLock {
    private val lock = AtomicBoolean(false)

    fun acquire(): Boolean = lock.compareAndSet(false, true)

    fun release() {
        lock.set(false)
    }

    inline fun <T> withLock(block: () -> T): T? {
        if (!acquire()) return null
        return try {
            block()
        } finally {
            release()
        }
    }
}
