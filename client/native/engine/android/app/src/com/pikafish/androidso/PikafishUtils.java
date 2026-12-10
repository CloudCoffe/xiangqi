package com.pikafish.androidso;

import android.content.Context;

import com.cocos.lib.GlobalObject;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;

/** JNI surface expected by libpikafishso.so. */
public final class PikafishUtils {
    private static final String NNUE_ASSET = "pikafish.nnue";
    private static final String NNUE_FILE = "pikafish-8297824a.nnue";

    static {
        System.loadLibrary("pikafishso");
    }

    private PikafishUtils() {
    }

    public static native void engineRun(String command);

    public static native String getReply();

    public static native void startEngine();

    public static native void stopEngine();

    public static native String stringFromJNI();

    /**
     * Materialize the packaged network and return the absolute path used as
     * the UCI EvalFile option.
     */
    public static synchronized String prepare() throws IOException {
        Context context = GlobalObject.getContext();
        if (context == null) {
            throw new IOException("Cocos Android context is not ready");
        }

        File target = new File(context.getFilesDir(), NNUE_FILE);
        if (target.isFile() && target.length() > 0L) {
            return target.getAbsolutePath();
        }

        File temporary = new File(context.getFilesDir(), NNUE_FILE + ".tmp");
        if (temporary.exists() && !temporary.delete()) {
            throw new IOException("Could not remove stale NNUE temporary file");
        }

        try (InputStream input = new BufferedInputStream(context.getAssets().open(NNUE_ASSET));
             BufferedOutputStream output = new BufferedOutputStream(new FileOutputStream(temporary))) {
            byte[] buffer = new byte[64 * 1024];
            int count;
            while ((count = input.read(buffer)) != -1) {
                output.write(buffer, 0, count);
            }
        }

        if (!temporary.renameTo(target)) {
            target.delete();
            if (!temporary.renameTo(target)) {
                throw new IOException("Could not publish NNUE file");
            }
        }
        return target.getAbsolutePath();
    }
}
