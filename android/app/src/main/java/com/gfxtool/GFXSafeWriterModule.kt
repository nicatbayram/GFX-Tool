package com.gfxtool

import android.net.Uri
import com.facebook.react.bridge.Callback
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.facebook.react.bridge.WritableNativeArray
import com.facebook.react.bridge.WritableNativeMap
import com.facebook.react.module.annotations.ReactModule
import com.gfxtool.core.GFXSafeWriter
import com.gfxtool.core.GFXWriteLock

@ReactModule(name = GFXSafeWriterModule.NAME)
class GFXSafeWriterModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        const val NAME = "GFXSafeWriter"
    }

    override fun getName(): String = NAME

    @ReactMethod
    fun applyGfxSettings(
        uriString: String,
        settings: ReadableMap,
        onSuccess: Callback,
        onError: Callback
    ) {
        val uri = Uri.parse(uriString)
        val map = readableMapToStringMap(settings)

        if (!GFXWriteLock.acquire()) {
            onError.invoke("ERROR_IO_ERROR", "Write already in progress")
            return
        }

        val thread = Thread({
            try {
                val context = reactApplicationContext
                val result = GFXSafeWriter.applyGfxSettings(context, uri, map)

                reactApplicationContext.runOnJSQueueThread {
                    when (result) {
                        is GFXSafeWriter.GfxResult.Success -> {
                            val keysArray: WritableArray = WritableNativeArray()
                            for (key in result.keysModified) {
                                keysArray.pushString(key)
                            }
                            onSuccess.invoke(keysArray)
                        }
                        is GFXSafeWriter.GfxResult.Failure -> {
                            onError.invoke(result.code, result.message)
                        }
                    }
                }
            } catch (e: Exception) {
                reactApplicationContext.runOnJSQueueThread {
                    onError.invoke("ERROR_IO_ERROR", "Unexpected error: ${e.message}")
                }
            } finally {
                GFXWriteLock.release()
            }
        }, "GFXSafeWriter-IO")

        thread.start()
    }

    @ReactMethod
    fun validateSettings(settings: ReadableMap, promise: Promise) {
        val map = readableMapToStringMap(settings)
        val error = GFXSafeWriter.validateSettings(map)

        val resultMap: WritableMap = WritableNativeMap()
        if (error == null) {
            resultMap.putBoolean("valid", true)
        } else {
            resultMap.putBoolean("valid", false)
            resultMap.putString("error", error)
        }
        promise.resolve(resultMap)
    }

    private fun readableMapToStringMap(readableMap: ReadableMap): Map<String, String> {
        val map = mutableMapOf<String, String>()
        val iterator = readableMap.keySetIterator()
        while (iterator.hasNextKey()) {
            val key = iterator.nextKey()
            val value = readableMap.getString(key)
            if (value != null) {
                map[key] = value
            }
        }
        return map
    }
}
